import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Mode, FormData, GeneratedScript, AspectRatio, ReferenceMode, GenderSelection } from './types';
import { STORYTELLING_FORMULAS, TONES_OF_VOICE, TARGET_AUDIENCES, RELATE_FORMULAS } from './constants';
import { generateScripts, generateImage, generateVideoPrompt, generateTextToVideoPrompt, generateVeo3VideoPrompt } from './services/geminiService';
import Icon from './components/Icon';
import ScriptCard from './components/ScriptCard';

const GENDER_LABELS: Record<GenderSelection, string> = {
    wanita: 'Wanita',
    pria: 'Pria',
    'pria & wanita': 'Pria & Wanita'
};

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string>('');
  const [tempApiKey, setTempApiKey] = useState<string>('');
  const [formData, setFormData] = useState<FormData>({
    mode: Mode.GENERAL,
    topic: '',
    productName: '',
    productDescription: '',
    durationMinutes: '',
    durationSeconds: '30',
    scriptCount: 1,
    selectedFormulas: [],
    tone: TONES_OF_VOICE[0],
    audience: 'Pria & Wanita',
    seoFriendly: true,
    hardSelling: false,
    salesFormulaType: 'storytelling',
    generateImagePrompts: false,
    autoGenerateImages: false, // Default is OFF
    aspectRatio: '9:16',
    gender: 'pria & wanita',
    useReferenceModel: false,
    referenceImage: undefined,
    referenceMode: 'kreatif',
    scriptSource: 'ai',
    manualScript: '',
  });
  const [generatedScripts, setGeneratedScripts] = useState<GeneratedScript[]>([]);
  const [history, setHistory] = useState<GeneratedScript[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedHistoryId, setCopiedHistoryId] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('AI sedang bersiap...');
  const resultsRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoGenerationQueueRef = useRef<string[]>([]);

  // Helper function to save history to localStorage
  const saveHistoryToLocalStorage = (historyToSave: GeneratedScript[]) => {
    try {
      // Create a deep copy to avoid mutating the live state and to ensure all data is saved
      const historyForStorage = JSON.parse(JSON.stringify(historyToSave));
      localStorage.setItem('scriptmate_history', JSON.stringify(historyForStorage));
    } catch (e) {
      console.error("Failed to save history to localStorage", e);
    }
  };

  useEffect(() => {
    try {
      const storedApiKey = localStorage.getItem('scriptmate_api_key');
      if (storedApiKey) {
          setApiKey(storedApiKey);
          setTempApiKey(storedApiKey);
      }
      const storedHistory = localStorage.getItem('scriptmate_history');
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }
    } catch (e) {
      console.error("Failed to load from localStorage", e);
      setHistory([]);
    }
  }, []);

  const handleApiKeySave = () => {
    if (tempApiKey.trim()) {
        const key = tempApiKey.trim();
        localStorage.setItem('scriptmate_api_key', key);
        setApiKey(key);
        alert('API Key saved!');
    }
  };

  useEffect(() => {
    let interval: number | null = null;
    if (isLoading) {
      const messages = [
        "Menganalisis permintaan Anda...", "Memilih hook yang paling menarik...", "Menyusun alur cerita...", "Membuat caption yang memikat...", "Jika topik butuh info baru, saya akan browsing Google...",
        ...(formData.generateImagePrompts ? ["Merancang prompt visual untuk setiap adegan..."] : [])
      ];
      let messageIndex = 0;
      setLoadingMessage(messages[0]);
      interval = setInterval(() => {
        messageIndex = (messageIndex + 1) % messages.length;
        setLoadingMessage(messages[messageIndex]);
      }, 2500);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [isLoading, formData.generateImagePrompts]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'scriptCount' ? parseInt(value, 10) : value }));
  };

  const handleFormulaToggle = (formulaId: string) => {
    setFormData(prev => ({ ...prev, selectedFormulas: prev.selectedFormulas.includes(formulaId) ? prev.selectedFormulas.filter(id => id !== formulaId) : [...prev.selectedFormulas, formulaId] }));
  };
  
  const handleFormulaTypeChange = (type: 'storytelling' | 'relate') => {
    setFormData(prev => ({ ...prev, salesFormulaType: type, selectedFormulas: [] }));
  };

  const setMode = (mode: Mode) => {
    setFormData(prev => ({ ...prev, mode, selectedFormulas: [], salesFormulaType: 'storytelling' }));
    setGeneratedScripts([]);
    setError(null);
  };
  
  const updateScriptInHistory = (updatedScript: GeneratedScript) => {
    setHistory(prevHistory => {
      const newHistory = prevHistory.map(h => h.id === updatedScript.id ? updatedScript : h);
      saveHistoryToLocalStorage(newHistory);
      return newHistory;
    });
  };

  const handleGenerateVideoPrompt = useCallback(async (scriptId: string, promptIndex: number, imageBase64: string) => {
    if (!apiKey) {
      setError("Harap masukkan dan simpan API Key Anda terlebih dahulu.");
      return;
    }
    // Find the script from the current state to get context (like the original prompt)
    const script = generatedScripts.find(s => s.id === scriptId) || history.find(s => s.id === scriptId);
    const promptItem = script?.imagePrompts?.[promptIndex];

    if (!script || !promptItem) {
      console.error("Could not find script or prompt data for video prompt generation.");
      const errorMsg = 'Data skrip tidak ditemukan untuk membuat prompt video.';
      setGeneratedScripts(prev => prev.map(s => {
        if (s.id === scriptId && s.imagePrompts) {
          return { ...s, imagePrompts: s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingVideoPrompt: false, videoPromptError: errorMsg } : p) };
        }
        return s;
      }));
      return;
    }
    
    setGeneratedScripts(prev => prev.map(s => {
      if (s.id === scriptId && s.imagePrompts) {
        return { ...s, imagePrompts: s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingVideoPrompt: true, videoPromptError: undefined } : p) };
      }
      return s;
    }));

    try {
      const imageForVideoPrompt = { data: imageBase64, mimeType: 'image/png' };
      const originalPromptForContext = promptItem.manualPrompt || promptItem.prompt;
      const videoPrompt = await generateVideoPrompt(imageForVideoPrompt, originalPromptForContext, apiKey);
      
      setGeneratedScripts(prevScripts => {
        const newScripts = prevScripts.map(s => {
          if (s.id === scriptId && s.imagePrompts) {
            const updatedPrompts = s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingVideoPrompt: false, videoPrompt: videoPrompt } : p);
            const updatedScript = { ...s, imagePrompts: updatedPrompts };
            updateScriptInHistory(updatedScript);
            return updatedScript;
          }
          return s;
        });
        return newScripts;
      });
    } catch (err: any) {
      setGeneratedScripts(prevScripts => prevScripts.map(s => {
        if (s.id === scriptId && s.imagePrompts) {
          return { ...s, imagePrompts: s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingVideoPrompt: false, videoPromptError: err.message || 'Terjadi kesalahan.' } : p) };
        }
        return s;
      }));
    }
  }, [generatedScripts, history, apiKey]);


  const handleGenerateImage = useCallback(async (scriptId: string, promptIndex: number) => {
    if (!apiKey) {
      setError("Harap masukkan dan simpan API Key Anda terlebih dahulu.");
      return;
    }
    const script = generatedScripts.find(s => s.id === scriptId);
    if (!script || !script.imagePrompts?.[promptIndex]) {
      console.error("Could not find script data for image generation.");
      return;
    }
    
    setGeneratedScripts(prev => prev.map(s => {
      if (s.id === scriptId && s.imagePrompts) {
        return { ...s, imagePrompts: s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isLoading: true, error: undefined } : p) };
      }
      return s;
    }));

    try {
      const promptItem = script.imagePrompts[promptIndex];
      const finalPrompt = promptItem.manualPrompt || promptItem.prompt;
      const imageBase64 = await generateImage(finalPrompt, script.aspectRatio, apiKey, formData.referenceImage, script.referenceMode);

      setGeneratedScripts(prev => {
        const newScripts = prev.map(s => {
          if (s.id === scriptId) {
            const updatedPrompts = s.imagePrompts!.map((p, idx) => idx === promptIndex ? { ...p, isLoading: false, base64: imageBase64 } : p);
            const updatedScript = { ...s, imagePrompts: updatedPrompts };
            updateScriptInHistory(updatedScript);
            return updatedScript;
          }
          return s;
        });
        return newScripts;
      });
      
      await handleGenerateVideoPrompt(scriptId, promptIndex, imageBase64);

    } catch (imageErr: any) {
      setGeneratedScripts(prevScripts => prevScripts.map(s => {
        if (s.id === scriptId && s.imagePrompts) {
          return { ...s, imagePrompts: s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isLoading: false, error: imageErr.message || 'Terjadi kesalahan.' } : p) };
        }
        return s;
      }));
    }
  }, [generatedScripts, formData.referenceImage, apiKey, handleGenerateVideoPrompt]);

  useEffect(() => {
    const processQueue = async () => {
      if (!apiKey) return;
      const scriptToProcess = generatedScripts.find(s => autoGenerationQueueRef.current.includes(s.id));
      if (!scriptToProcess || !scriptToProcess.imagePrompts) return;
      const isCurrentlyProcessing = scriptToProcess.imagePrompts.some(p => p.isLoading || p.isGeneratingVideoPrompt);
      if(isCurrentlyProcessing) return;
      const nextPromptIndex = scriptToProcess.imagePrompts.findIndex(p => !p.base64 && !p.error);
      if (nextPromptIndex === -1) {
        autoGenerationQueueRef.current = autoGenerationQueueRef.current.filter(id => id !== scriptToProcess.id);
        setGeneratedScripts(prev => [...prev]); 
        return;
      }

      const promptItem = scriptToProcess.imagePrompts[nextPromptIndex];
      const finalPrompt = promptItem.manualPrompt || promptItem.prompt;
      const aspectRatioToUse = scriptToProcess.aspectRatio;
      
      setGeneratedScripts(prev => prev.map(s => s.id === scriptToProcess.id ? { ...s, imagePrompts: s.imagePrompts!.map((p, idx) => idx === nextPromptIndex ? {...p, isLoading: true, error: undefined} : p) } : s));

      try {
        const imageBase64 = await generateImage(finalPrompt, aspectRatioToUse, apiKey, formData.referenceImage, scriptToProcess.referenceMode);
        
        setGeneratedScripts(prev => {
          const newScripts = prev.map(s => {
            if (s.id === scriptToProcess.id) {
              const updatedPrompts = s.imagePrompts!.map((p, idx) => idx === nextPromptIndex ? { ...p, isLoading: false, base64: imageBase64 } : p);
              const updatedScript = { ...s, imagePrompts: updatedPrompts };
              updateScriptInHistory(updatedScript);
              return updatedScript;
            }
            return s;
          });
          return newScripts;
        });
        
        await handleGenerateVideoPrompt(scriptToProcess.id, nextPromptIndex, imageBase64);

      } catch (imageErr: any) {
        setGeneratedScripts(prev => prev.map(s => s.id === scriptToProcess.id ? { ...s, imagePrompts: s.imagePrompts!.map((p, idx) => idx === nextPromptIndex ? {...p, isLoading: false, error: imageErr.message} : p) } : s));
      }
    };
    if (autoGenerationQueueRef.current.length > 0) {
      processQueue();
    }
  }, [generatedScripts, formData.referenceImage, apiKey, handleGenerateVideoPrompt]);
  
  const handleGenerateTextVideoPrompt = useCallback(async (scriptId: string, promptIndex: number) => {
    if (!apiKey) { setError("Harap masukkan dan simpan API Key Anda terlebih dahulu."); return; }
    const script = generatedScripts.find(s => s.id === scriptId) || history.find(s => s.id === scriptId);
    if (!script || !script.imagePrompts?.[promptIndex]) {
      console.error("Could not find script data for text-to-video prompt generation.");
      return;
    }
    const promptItem = script.imagePrompts[promptIndex];
    setGeneratedScripts(prev => prev.map(s => {
      if (s.id === scriptId && s.imagePrompts) {
        return { ...s, imagePrompts: s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingTextVideoPrompt: true, textVideoPromptError: undefined } : p) };
      }
      return s;
    }));
    try {
      const sceneDescription = promptItem.source;
      const textVideoPrompt = await generateTextToVideoPrompt(sceneDescription, apiKey);
      setGeneratedScripts(prevScripts => {
        const newScripts = prevScripts.map(s => {
          if (s.id === scriptId && s.imagePrompts) {
            const updatedPrompts = s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingTextVideoPrompt: false, textVideoPrompt: textVideoPrompt } : p);
            const updatedScript = { ...s, imagePrompts: updatedPrompts };
            updateScriptInHistory(updatedScript);
            return updatedScript;
          }
          return s;
        });
        return newScripts;
      });
    } catch (err: any) {
      setGeneratedScripts(prevScripts => prevScripts.map(s => {
        if (s.id === scriptId && s.imagePrompts) {
          return { ...s, imagePrompts: s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingTextVideoPrompt: false, textVideoPromptError: err.message || 'Terjadi kesalahan.' } : p) };
        }
        return s;
      }));
    }
  }, [generatedScripts, history, apiKey]);

  const handleGenerateVeo3VideoPrompt = useCallback(async (scriptId: string, promptIndex: number) => {
    if (!apiKey) { setError("Harap masukkan dan simpan API Key Anda terlebih dahulu."); return; }
    const script = generatedScripts.find(s => s.id === scriptId) || history.find(s => s.id === scriptId);
    if (!script || !script.imagePrompts?.[promptIndex] || !script.imagePrompts[promptIndex].base64) {
      console.error("Could not find script or image data for Veo 3 video prompt generation.");
      return;
    }
    const promptItem = script.imagePrompts[promptIndex];
    setGeneratedScripts(prev => prev.map(s => {
      if (s.id === scriptId && s.imagePrompts) {
        return { ...s, imagePrompts: s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingVeo3VideoPrompt: true, veo3VideoPromptError: undefined } : p) };
      }
      return s;
    }));
    try {
      const imageForVideoPrompt = { data: promptItem.base64, mimeType: 'image/png' };
      const sceneDescriptionForContext = promptItem.source;
      const videoPrompt = await generateVeo3VideoPrompt(imageForVideoPrompt, sceneDescriptionForContext, apiKey);
      setGeneratedScripts(prevScripts => {
        const newScripts = prevScripts.map(s => {
          if (s.id === scriptId && s.imagePrompts) {
            const updatedPrompts = s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingVeo3VideoPrompt: false, veo3VideoPrompt: videoPrompt } : p);
            const updatedScript = { ...s, imagePrompts: updatedPrompts };
            updateScriptInHistory(updatedScript);
            return updatedScript;
          }
          return s;
        });
        return newScripts;
      });
    } catch (err: any) {
      setGeneratedScripts(prevScripts => prevScripts.map(s => {
        if (s.id === scriptId && s.imagePrompts) {
          return { ...s, imagePrompts: s.imagePrompts.map((p, idx) => idx === promptIndex ? { ...p, isGeneratingVeo3VideoPrompt: false, veo3VideoPromptError: err.message || 'Terjadi kesalahan.' } : p) };
        }
        return s;
      }));
    }
  }, [generatedScripts, history, apiKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey) {
      setError("Harap masukkan dan simpan API Key Anda terlebih dahulu.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedScripts([]);

    try {
      const result = await generateScripts(formData, apiKey);
      if (formData.generateImagePrompts && formData.autoGenerateImages) {
        autoGenerationQueueRef.current = result.filter(s => s.imagePrompts && s.imagePrompts.length > 0).map(s => s.id);
      } else {
        autoGenerationQueueRef.current = [];
      }
      setGeneratedScripts(result);
      if (result.length > 0) {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setHistory(prev => {
            const newHistory = [...result, ...prev].slice(0, 50);
            saveHistoryToLocalStorage(newHistory);
            return newHistory;
        });
      }
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePromptChange = (scriptId: string, promptIndex: number, newPrompt: string) => {
    setGeneratedScripts(prevScripts => 
        prevScripts.map(script => {
            if (script.id === scriptId && script.imagePrompts) {
                const newImagePrompts = [...script.imagePrompts];
                newImagePrompts[promptIndex] = { ...newImagePrompts[promptIndex], manualPrompt: newPrompt };
                return { ...script, imagePrompts: newImagePrompts };
            }
            return script;
        })
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setFormData(prev => ({ ...prev, referenceImage: { data: base64String, mimeType: file.type } }));
      };
      reader.readAsDataURL(file);
    }
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => {
        const newHistory = prev.filter(item => item.id !== id);
        saveHistoryToLocalStorage(newHistory);
        return newHistory;
    });
  };

  const copyHistoryItem = (item: GeneratedScript) => {
    const imagePromptsText = item.imagePrompts && item.imagePrompts.length > 0 ? `\n\n--- VISUALISASI SCENE (PROMPTS) ---\n${item.imagePrompts.map(p => { let promptBlock = `Sumber: "${p.source}"\nPrompt Gambar: ${p.manualPrompt || p.prompt}`; if (p.textVideoPrompt) { promptBlock += `\nPrompt Text To Video: "${p.textVideoPrompt}"`; } if (p.videoPrompt) { promptBlock += `\nPrompt Image To Video: "${p.videoPrompt}"`; } if (p.veo3VideoPrompt) { promptBlock += `\nPrompt Image to Video (Veo 3): "${p.veo3VideoPrompt}"`; } return promptBlock; }).join('\n\n')}` : '';
    const groundingChunksText = item.groundingChunks && item.groundingChunks.length > 0 ? `\n\n--- SUMBER DARI GOOGLE SEARCH ---\n${item.groundingChunks.map(c => `${c.web.title || 'Untitled'}: ${c.web.uri}`).join('\n')}` : '';
    const fullContent = `--- SCRIPT ---\n${String(item.scriptContent || '')}${groundingChunksText}\n\n--- CAPTION ---\n${item.caption || ''}\n\n--- HASHTAGS ---\n${item.hashtags ? item.hashtags.join(' ') : ''}${imagePromptsText}`.trim();
    navigator.clipboard.writeText(fullContent).then(() => {
        setCopiedHistoryId(item.id);
        setTimeout(() => setCopiedHistoryId(null), 2000);
    });
  };
  
  const downloadHistoryItem = useCallback((item: GeneratedScript) => {
    const imagePromptsText = item.imagePrompts && item.imagePrompts.length > 0 ? `\n\n[VISUALISASI SCENE (PROMPTS)]\n${item.imagePrompts.map(p => { let promptBlock = `Sumber: "${p.source}"\nPrompt Gambar: ${p.manualPrompt || p.prompt}`; if (p.textVideoPrompt) { promptBlock += `\nPrompt Text To Video: "${p.textVideoPrompt}"`; } if (p.videoPrompt) { promptBlock += `\nPrompt Image To Video: "${p.videoPrompt}"`; } if (p.veo3VideoPrompt) { promptBlock += `\nPrompt Image to Video (Veo 3): "${p.veo3VideoPrompt}"`; } return promptBlock; }).join('\n\n')}` : '';
    const groundingChunksText = item.groundingChunks && item.groundingChunks.length > 0 ? `\n\n[SUMBER DARI GOOGLE SEARCH]\n${item.groundingChunks.map(c => `${c.web.title || 'Untitled'}: ${c.web.uri}`).join('\n')}` : '';
    const fullContent = `[SCRIPT]\n${String(item.scriptContent || '')}${groundingChunksText}\n\n[CAPTION]\n${item.caption || ''}\n\n[HASHTAGS]\n${item.hashtags ? item.hashtags.join(' ') : ''}${imagePromptsText}`.trim();
    const safeFormula = item.storytellingFormula.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const filename = `skrip_riwayat_hook_${item.hookNumber}_${safeFormula}.txt`;
    const blob = new Blob([fullContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  const viewHistoryItem = (id: string) => {
    const itemToView = history.find(item => item.id === id);
    if (itemToView) {
        setGeneratedScripts([itemToView]);
        setError(null);
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderInputField = (name: keyof FormData, label: string, placeholder: string, type: 'input' | 'textarea' = 'input') => (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-slate-300 mb-1">{label}</label>
      {type === 'textarea' ? <textarea id={name} name={name} value={String(formData[name])} onChange={handleInputChange} placeholder={placeholder} rows={3} className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition disabled:opacity-50 disabled:cursor-not-allowed"></textarea>
      : <input id={name} name={name} type="text" value={String(formData[name])} onChange={handleInputChange} placeholder={placeholder} className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition disabled:opacity-50 disabled:cursor-not-allowed" />}
    </div>
  );

  const renderSelectField = (name: keyof FormData, label: string, options: string[]) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-slate-300 mb-1">{label}</label>
        <select id={name} name={name} value={String(formData[name])} onChange={handleInputChange} className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition disabled:opacity-50 disabled:cursor-not-allowed">
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
    </div>
  );
  
  const isAiScriptMode = formData.scriptSource === 'ai';

  return (
    <div className="min-h-screen flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <header className="text-center mb-6 w-full max-w-7xl">
        <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-500">ScriptMate AI</h1>
        <p className="text-slate-400 mt-2">
          Copywriter & Sutradara Visual{' '}
          <a 
            href="https://akariu.blogspot.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-indigo-400 hover:text-indigo-300 underline"
          >
            https://akariu.blogspot.com/
          </a>
        </p>
      </header>
      
      <main className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-800/50 rounded-xl p-6 space-y-3 sticky top-8">
            <label htmlFor="apiKey" className="block text-sm font-medium text-slate-200">
                Masukkan Gemini API Key Anda
            </label>
            <p className="text-xs text-slate-400">
                Anda bisa mendapatkan API Key gratis di{' '}
                <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">
                    Google AI Studio
                </a>.
                Key Anda akan disimpan di browser ini.
            </p>
            <div className="flex gap-2">
                <input
                    id="apiKey"
                    type="password"
                    value={tempApiKey}
                    onChange={(e) => setTempApiKey(e.target.value)}
                    placeholder="Masukkan API Key..."
                    className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
                <button
                    type="button"
                    onClick={handleApiKeySave}
                    className="bg-indigo-600 text-white font-semibold px-4 py-2 rounded-md hover:bg-indigo-500 transition-colors duration-200 flex-shrink-0"
                >
                    Simpan
                </button>
            </div>
          </div>
          <form onSubmit={handleSubmit} className="bg-slate-800/50 rounded-xl p-6 space-y-6 sticky top-56">
            <fieldset disabled={!apiKey} className="space-y-6">
              <div className="grid grid-cols-2 gap-2 bg-slate-700 p-1 rounded-lg">
                {(Object.values(Mode) as Mode[]).map(m => <button type="button" key={m} onClick={() => setMode(m)} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors duration-200 ${formData.mode === m ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-600/50'}`}>{m}</button>)}
              </div>

              <fieldset disabled={!isAiScriptMode} className="space-y-6 disabled:opacity-50">
                {formData.mode === Mode.GENERAL ? renderInputField('topic', 'Topik / Ide Konten', 'cth: Manfaat minum air putih') : (<>{renderInputField('productName', 'Nama Produk', 'cth: Serum Pencerah Wajah')}{renderInputField('productDescription', 'Deskripsi Produk', 'cth: Mengandung vitamin C...', 'textarea')}</>)}
                <div className="flex items-end gap-4">
                  <div className="flex-grow">
                    <label htmlFor="durationMinutes" className="block text-sm font-medium text-slate-300 mb-1">Durasi (Menit:Detik)</label>
                    <div className="flex items-center gap-2">
                        <input id="durationMinutes" name="durationMinutes" type="number" value={formData.durationMinutes} onChange={handleInputChange} min="0" placeholder="M" className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed" aria-label="Durasi menit"/>
                        <input id="durationSeconds" name="durationSeconds" type="number" value={formData.durationSeconds} onChange={handleInputChange} min="0" max="59" placeholder="D" className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed" aria-label="Durasi detik"/>
                    </div>
                  </div>
                  <div className="w-32 flex-shrink-0">
                    <label htmlFor="scriptCount" className="block text-sm font-medium text-slate-300 mb-1">Jumlah Skrip</label>
                    <input id="scriptCount" name="scriptCount" type="number" value={formData.scriptCount} onChange={handleInputChange} min="1" max="20" className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed" />
                  </div>
                </div>
              </fieldset>

              <div className="grid grid-cols-2 gap-4">{renderSelectField('tone', 'Gaya Bahasa', TONES_OF_VOICE)}{renderSelectField('audience', 'Target Audiens', TARGET_AUDIENCES)}</div>

              <div className="space-y-4 pt-4 border-t border-slate-700/50">
                  <div className="flex items-center justify-between">
                      <label htmlFor="seoFriendly" className="text-sm font-medium text-slate-300">SEO Friendly</label>
                      <input type="checkbox" id="seoFriendly" name="seoFriendly" checked={formData.seoFriendly} onChange={e => setFormData(prev => ({ ...prev, seoFriendly: e.target.checked }))} className="sr-only peer" />
                      <div className="relative w-11 h-6 bg-slate-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-indigo-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600 cursor-pointer" onClick={() => setFormData(p => ({...p, seoFriendly: !p.seoFriendly}))}></div>
                  </div>
                  {formData.mode === Mode.SALES && (
                      <fieldset disabled={!isAiScriptMode} className="disabled:opacity-50">
                          <div className="flex items-center justify-between">
                              <label htmlFor="hardSelling" className="text-sm font-medium text-slate-300">Hard Selling</label>
                              <input type="checkbox" id="hardSelling" name="hardSelling" checked={formData.hardSelling} onChange={e => setFormData(prev => ({ ...prev, hardSelling: e.target.checked }))} className="sr-only peer" />
                              <div className="relative w-11 h-6 bg-slate-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-indigo-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600 cursor-pointer" onClick={() => setFormData(p => ({...p, hardSelling: !p.hardSelling}))}></div>
                          </div>
                      </fieldset>
                  )}
                  <div className="flex items-center justify-between">
                      <label htmlFor="generateImagePrompts" className="text-sm font-medium text-slate-300">Visualisasi Scene</label>
                      <input type="checkbox" id="generateImagePrompts" name="generateImagePrompts" checked={formData.generateImagePrompts} onChange={e => setFormData(prev => ({ ...prev, generateImagePrompts: e.target.checked }))} className="sr-only peer" />
                      <div className="relative w-11 h-6 bg-slate-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-indigo-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600 cursor-pointer" onClick={() => setFormData(p => ({...p, generateImagePrompts: !p.generateImagePrompts}))}></div>
                  </div>

                  {formData.generateImagePrompts && (
                      <div className="pl-4 mt-2 space-y-4 pt-4 border-t border-slate-700/50">
                          <div className="flex items-center justify-between">
                              <label htmlFor="autoGenerateImages" className="text-sm font-medium text-slate-300">Buatin gambar langsung</label>
                              <input type="checkbox" id="autoGenerateImages" name="autoGenerateImages" checked={formData.autoGenerateImages} onChange={e => setFormData(prev => ({ ...prev, autoGenerateImages: e.target.checked }))} className="sr-only peer" />
                              <div className="relative w-11 h-6 bg-slate-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-indigo-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600 cursor-pointer" onClick={() => setFormData(p => ({...p, autoGenerateImages: !p.autoGenerateImages}))}></div>
                          </div>
                          <p className="text-xs text-slate-400 -mt-2">Jika aktif, AI akan langsung membuat semua gambar setelah skrip jadi. (Memakai lebih banyak kuota)</p>
                          <div>
                              <label className="block text-sm font-medium text-slate-300 mb-2">Rasio Aspek Gambar</label>
                              <div className="grid grid-cols-3 gap-2 bg-slate-700 p-1 rounded-lg">
                                  {(['9:16', '16:9', '1:1'] as AspectRatio[]).map(ratio => (<button type="button" key={ratio} onClick={() => setFormData(p => ({...p, aspectRatio: ratio}))} className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors duration-200 ${formData.aspectRatio === ratio ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-600/50'}`}>{ratio === '1:1' ? 'Persegi' : ratio}</button>))}
                              </div>
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-slate-300 mb-2">Gender Model</label>
                              <div className="grid grid-cols-3 gap-2 bg-slate-700 p-1 rounded-lg">
                                  {(Object.keys(GENDER_LABELS) as GenderSelection[]).map(gender => (<button type="button" key={gender} onClick={() => setFormData(p => ({...p, gender: gender}))} className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors duration-200 ${formData.gender === gender ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-600/50'}`}>{GENDER_LABELS[gender]}</button>))}
                              </div>
                          </div>
                          <div className="flex items-center justify-between">
                              <label htmlFor="useReferenceModel" className="text-sm font-medium text-slate-300">Referensi Model</label>
                              <input type="checkbox" id="useReferenceModel" name="useReferenceModel" checked={formData.useReferenceModel} onChange={e => setFormData(prev => ({ ...prev, useReferenceModel: e.target.checked, referenceImage: undefined }))} className="sr-only peer" />
                              <div className="relative w-11 h-6 bg-slate-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-indigo-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600 cursor-pointer" onClick={() => setFormData(p => ({...p, useReferenceModel: !p.useReferenceModel, referenceImage: undefined}))}></div>
                          </div>
                          {formData.useReferenceModel && (<div className="space-y-3 bg-slate-700/30 p-3 rounded-lg"><input type="file" accept="image/*" onChange={handleImageUpload} ref={fileInputRef} className="hidden" /><button type="button" onClick={() => fileInputRef.current?.click()} className="w-full text-sm text-center bg-slate-600/50 hover:bg-slate-600 text-slate-300 py-2 rounded-md">{formData.referenceImage ? 'Ganti Gambar Referensi' : 'Upload Gambar Referensi'}</button>{formData.referenceImage && (<div className="space-y-3"><div className="mt-2 relative"><img src={`data:${formData.referenceImage.mimeType};base64,${formData.referenceImage.data}`} alt="Pratinjau Referensi" className="rounded-lg w-full h-auto object-contain max-h-48" /></div><div className="grid grid-cols-2 gap-2 bg-slate-900/50 p-1 rounded-lg">{(['kreatif', 'pose-background'] as ReferenceMode[]).map(mode => (<button type="button" key={mode} onClick={() => setFormData(p => ({...p, referenceMode: mode}))} className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors duration-200 ${formData.referenceMode === mode ? 'bg-purple-600 text-white shadow' : 'text-slate-300 hover:bg-slate-600/50'}`}>{mode === 'kreatif' ? 'Kreatif' : 'Pose & BG'}</button>))}</div></div>)}</div>)}
                      </div>
                  )}
              </div>
              <fieldset disabled={!isAiScriptMode} className="disabled:opacity-50">
                  <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">{formData.mode === Mode.SALES ? 'Pilih Tipe & Rumus Jualan' : 'Pilih Rumus Storytelling (Opsional)'}</label>
                      {formData.mode === Mode.SALES ? (<div className='space-y-4'><div className="grid grid-cols-2 gap-2 bg-slate-700 p-1 rounded-lg"><button type="button" onClick={() => handleFormulaTypeChange('storytelling')} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors duration-200 ${formData.salesFormulaType === 'storytelling' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-600/50'}`}>Storytelling</button><button type="button" onClick={() => handleFormulaTypeChange('relate')} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors duration-200 ${formData.salesFormulaType === 'relate' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-600/50'}`}>Relate</button></div><div className="max-h-40 overflow-y-auto space-y-2 pr-2">{(formData.salesFormulaType === 'storytelling' ? STORYTELLING_FORMULAS : RELATE_FORMULAS).map(formula => (<button type="button" key={formula.id} onClick={() => handleFormulaToggle(formula.id)} className={`w-full text-left text-xs px-3 py-2 rounded-md transition-colors duration-200 flex items-center justify-between ${formData.selectedFormulas.includes(formula.id) ? 'bg-indigo-500/30 text-indigo-300 ring-1 ring-indigo-500' : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/50'}`}><span>{formula.label}</span>{formData.selectedFormulas.includes(formula.id) && <Icon type="check" className="w-4 h-4" />}</button>))}</div></div>) : (<div className="max-h-40 overflow-y-auto space-y-2 pr-2">{STORYTELLING_FORMULAS.map(formula => (<button type="button" key={formula.id} onClick={() => handleFormulaToggle(formula.id)} className={`w-full text-left text-xs px-3 py-2 rounded-md transition-colors duration-200 flex items-center justify-between ${formData.selectedFormulas.includes(formula.id) ? 'bg-indigo-500/30 text-indigo-300 ring-1 ring-indigo-500' : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/50'}`}><span>{formula.label}</span>{formData.selectedFormulas.includes(formula.id) && <Icon type="check" className="w-4 h-4" />}</button>))}</div>)}
                  </div>
              </fieldset>
              {formData.generateImagePrompts && (<div className="space-y-4 pt-4 border-t border-slate-700/50"><label className="block text-sm font-medium text-slate-300 mb-2">Sumber Skrip</label><div className="grid grid-cols-2 gap-2 bg-slate-700 p-1 rounded-lg"><button type="button" onClick={() => setFormData(p => ({...p, scriptSource: 'ai'}))} className={`px-2 py-1.5 rounded-md text-sm font-semibold transition-colors duration-200 ${formData.scriptSource === 'ai' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-600/50'}`}>Buat skrip AI</button><button type="button" onClick={() => setFormData(p => ({...p, scriptSource: 'manual'}))} className={`px-2 py-1.5 rounded-md text-sm font-semibold transition-colors duration-200 ${formData.scriptSource === 'manual' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-600/50'}`}>Input Skrip Manual</button></div>{formData.scriptSource === 'manual' && (<div><label htmlFor="manualScript" className="block text-sm font-medium text-slate-300 mb-1">Skrip Manual Anda</label><textarea id="manualScript" name="manualScript" value={formData.manualScript} onChange={handleInputChange} placeholder="Tulis atau tempel skrip lengkap Anda di sini. AI akan menganalisis skrip ini untuk membuat visualisasi adegan, caption, dan hashtag." rows={8} className="w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition" /></div>)}</div>)}
              <button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold py-3 px-4 rounded-lg shadow-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">{isLoading ? (<><svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="http://www.w3.org/2000/svg"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg><span>Memproses...</span></>) : (<><Icon type="sparkles" className="w-5 h-5" />Buat Skrip</>)}</button>
            </fieldset>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-8">
          <div ref={resultsRef} className="space-y-4">
            {isLoading && (<div className="text-center p-8 bg-slate-800/50 rounded-xl min-h-[200px] flex flex-col justify-center items-center"><div className="relative w-16 h-16"><div className="absolute inset-0 bg-indigo-500 rounded-full opacity-20 animate-ping"></div><div className="relative flex justify-center items-center w-full h-full bg-slate-700 rounded-full"><Icon type="sparkles" className="w-8 h-8 text-indigo-400" /></div></div><p className="text-slate-300 font-semibold mt-4 text-lg">AI sedang meracik skrip terbaik...</p><p className="text-slate-400 text-sm mt-2 h-5 transition-opacity duration-500">{loadingMessage}</p></div>)}
            {error && <div className="bg-red-500/20 text-red-300 p-4 rounded-lg">{error}</div>}
            {generatedScripts.length > 0 && (<div className={`grid grid-cols-1 ${generatedScripts.length > 1 ? 'md:grid-cols-2' : ''} gap-6`}>{generatedScripts.map((script) => (<ScriptCard key={script.id} script={script} onGenerateImage={handleGenerateImage} onPromptChange={handlePromptChange} onGenerateVideoPrompt={handleGenerateVideoPrompt} onGenerateTextVideoPrompt={handleGenerateTextVideoPrompt} onGenerateVeo3VideoPrompt={handleGenerateVeo3VideoPrompt} />))}</div>)}
            {!isLoading && generatedScripts.length === 0 && !error && (<div className="text-center p-8 bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-700"><h3 className="text-lg font-semibold text-slate-300">Hasil skrip & visual Anda akan muncul di sini</h3><p className="text-slate-400 mt-1">{apiKey ? "Isi form di samping dan biarkan AI berkreasi!" : "Harap masukkan API Key Anda untuk memulai."}</p></div>)}
          </div>
          
          {history.length > 0 && (
             <div className="bg-slate-800/50 rounded-xl p-6">
                 <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Icon type="history" className="w-6 h-6" />Riwayat</h2>
                 <div className="max-h-96 overflow-y-auto space-y-3 pr-2">
                    {history.map(item => (
                       <div key={item.id} className="bg-slate-700/50 p-3 rounded-lg flex items-center justify-between gap-2 group">
                           <div className="truncate flex-1 cursor-pointer group/item" onClick={() => viewHistoryItem(item.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') viewHistoryItem(item.id); }} role="button" tabIndex={0} aria-label={`Tampilkan: ${String(item.scriptContent || 'Skrip tanpa konten').split('\n')[0]}`}>
                               <p className="text-sm text-slate-300 truncate font-medium group-hover/item:text-indigo-300 transition-colors">{String(item.scriptContent || 'Skrip tanpa konten').split('\n')[0]}</p>
                               <p className="text-xs text-slate-400 truncate">{item.storytellingFormula} - Hook #{item.hookNumber}</p>
                           </div>
                           <div className="flex items-center gap-1">
                                <button onClick={() => downloadHistoryItem(item)} className="p-2 rounded-full text-slate-400 hover:bg-slate-600 hover:text-white transition-colors duration-200 opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label="Download"><Icon type="download" className="w-4 h-4" /></button>
                               <button onClick={() => copyHistoryItem(item)} className="p-2 rounded-full text-slate-400 hover:bg-slate-600 hover:text-white transition-colors duration-200 opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label="Copy">{copiedHistoryId === item.id ? <Icon type="check" className="w-4 h-4 text-green-400" /> : <Icon type="copy" className="w-4 h-4" />}</button>
                               <button onClick={() => deleteHistoryItem(item.id)} className="p-2 rounded-full text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-colors duration-200 opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label="Delete"><Icon type="delete" className="w-4 h-4" /></button>
                           </div>
                       </div>
                    ))}
                 </div>
             </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;