
import React, { useState, useEffect } from 'react';
import { AppState, Story, ImageSize } from './types';
import StoryCreator from './components/StoryCreator';
import StoryViewer from './components/StoryViewer';
import ChatBot from './components/ChatBot';
import LiveVoice from './components/LiveVoice';

const App: React.FC = () => {
  const [view, setView] = useState<AppState>(AppState.HOME);
  const [currentStory, setCurrentStory] = useState<Story | null>(null);
  const [imageSize, setImageSize] = useState<ImageSize>('1K');
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(selected);
      }
    };
    checkKey();
  }, []);

  const handleOpenKeySelector = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true); // Assume success per guidelines
    }
  };

  const startStoryCreation = () => {
    if (!hasApiKey) {
      handleOpenKeySelector();
    }
    setView(AppState.CREATING);
  };

  const onStoryGenerated = (story: Story, size: ImageSize) => {
    setCurrentStory(story);
    setImageSize(size);
    setView(AppState.READING);
  };

  const renderView = () => {
    switch (view) {
      case AppState.HOME:
        return (
          <div className="flex flex-col items-center justify-center min-h-[70vh] gap-8">
            <div className="text-center space-y-4">
              <h1 className="text-5xl md:text-7xl font-extrabold text-purple-900 drop-shadow-lg">
                Magic <span className="text-pink-600">Storybook</span>
              </h1>
              <p className="text-xl md:text-2xl text-purple-600 font-medium">Where your imagination comes to life!</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl px-4">
              <div 
                onClick={startStoryCreation}
                className="glass-card p-8 rounded-[40px] flex flex-col items-center text-center cursor-pointer transition hover:scale-105 hover:shadow-2xl group border-2 border-transparent hover:border-purple-300"
              >
                <div className="w-20 h-20 bg-purple-100 rounded-3xl flex items-center justify-center mb-6 text-purple-600 text-4xl group-hover:bg-purple-600 group-hover:text-white transition">
                  <i className="fas fa-book-open"></i>
                </div>
                <h3 className="text-2xl font-bold text-purple-900 mb-2">Create a Story</h3>
                <p className="text-purple-500">Write a unique story and see beautiful magical pictures!</p>
              </div>

              <div 
                onClick={() => setView(AppState.CHAT)}
                className="glass-card p-8 rounded-[40px] flex flex-col items-center text-center cursor-pointer transition hover:scale-105 hover:shadow-2xl group border-2 border-transparent hover:border-pink-300"
              >
                <div className="w-20 h-20 bg-pink-100 rounded-3xl flex items-center justify-center mb-6 text-pink-600 text-4xl group-hover:bg-pink-600 group-hover:text-white transition">
                  <i className="fas fa-comment-dots"></i>
                </div>
                <h3 className="text-2xl font-bold text-purple-900 mb-2">Chat with Sparky</h3>
                <p className="text-purple-500">Ask Sparky the Dragon anything! He's super friendly.</p>
              </div>

              <div 
                onClick={() => setView(AppState.LIVE)}
                className="glass-card p-8 rounded-[40px] flex flex-col items-center text-center cursor-pointer transition hover:scale-105 hover:shadow-2xl group border-2 border-transparent hover:border-indigo-300"
              >
                <div className="w-20 h-20 bg-indigo-100 rounded-3xl flex items-center justify-center mb-6 text-indigo-600 text-4xl group-hover:bg-indigo-600 group-hover:text-white transition">
                  <i className="fas fa-microphone-alt"></i>
                </div>
                <h3 className="text-2xl font-bold text-purple-900 mb-2">Live Talk</h3>
                <p className="text-purple-500">Use the magic walkie-talkie to speak with Sparky!</p>
              </div>
            </div>

            {!hasApiKey && (
              <div className="mt-8 bg-yellow-100 p-6 rounded-2xl border-2 border-yellow-200 max-w-md text-center">
                <p className="text-yellow-800 font-bold mb-3">Magical Key Needed!</p>
                <p className="text-yellow-700 text-sm mb-4">To generate 1K/2K/4K high-quality illustrations, you need to select your own API key.</p>
                <button 
                  onClick={handleOpenKeySelector}
                  className="bg-yellow-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-yellow-700"
                >
                  Select API Key
                </button>
                <div className="mt-2 text-[10px] text-yellow-600 italic">
                  *Requires billing setup at <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline">ai.google.dev/gemini-api/docs/billing</a>
                </div>
              </div>
            )}
          </div>
        );
      case AppState.CREATING:
        return <StoryCreator onStoryGenerated={onStoryGenerated} onBack={() => setView(AppState.HOME)} />;
      case AppState.READING:
        return currentStory ? <StoryViewer initialStory={currentStory} imageSize={imageSize} onBack={() => setView(AppState.HOME)} /> : null;
      case AppState.CHAT:
        return <ChatBot onBack={() => setView(AppState.HOME)} />;
      case AppState.LIVE:
        return <LiveVoice onBack={() => setView(AppState.HOME)} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f9ff] text-slate-900">
      {/* Background Decor */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-20 z-0">
        <div className="absolute top-10 left-10 w-64 h-64 bg-purple-300 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-pink-300 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-300 rounded-full blur-3xl"></div>
      </div>

      <main className="relative z-10 container mx-auto py-12 px-4">
        {renderView()}
      </main>

      <footer className="relative z-10 text-center py-8 text-purple-400 font-medium">
        Made with magic ✨
      </footer>
    </div>
  );
};

export default App;
