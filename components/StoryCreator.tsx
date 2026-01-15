
import React, { useState } from 'react';
import { GeminiService } from '../services/geminiService';
import { Story, ImageSize } from '../types';

interface Props {
  onStoryGenerated: (story: Story, size: ImageSize) => void;
  onBack: () => void;
}

const StoryCreator: React.FC<Props> = ({ onStoryGenerated, onBack }) => {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState<ImageSize>('1K');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const handleCreate = async () => {
    if (!prompt) return;
    setLoading(true);
    try {
      setStatus('Casting a spell to write the story...');
      const story = await GeminiService.generateStory(prompt);
      
      setStatus('Painting the magical illustrations (this might take a moment)...');
      // Generate first image immediately to show progress
      const firstImage = await GeminiService.generateIllustration(story.pages[0].imagePrompt, size);
      story.pages[0].imageUrl = firstImage;

      onStoryGenerated(story, size);
    } catch (error) {
      console.error(error);
      alert('The magic fizzled out! Try again.');
    } finally {
      setLoading(false);
    }
  };

  const suggestions = ["A brave kitten in space", "A dragon who loves baking", "The secret life of my teddy bear", "A magical tree that grows candy"];

  return (
    <div className="max-w-2xl mx-auto p-6 glass-card rounded-3xl shadow-2xl">
      <button onClick={onBack} className="text-purple-600 mb-4 hover:underline">
        <i className="fas fa-arrow-left mr-2"></i> Back to Home
      </button>
      
      <h2 className="text-3xl font-bold text-purple-800 mb-6 text-center">What shall we write about?</h2>
      
      <div className="space-y-4">
        <textarea
          className="w-full p-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 outline-none text-lg"
          placeholder="E.g., A robot who learns to dance..."
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={loading}
        />

        <div className="flex gap-2 flex-wrap">
          {suggestions.map(s => (
            <button
              key={s}
              onClick={() => setPrompt(s)}
              className="px-4 py-2 bg-purple-100 text-purple-700 rounded-full hover:bg-purple-200 transition text-sm"
              disabled={loading}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-6">
          <label className="block text-purple-700 font-semibold mb-2">Magic Picture Quality:</label>
          <div className="flex gap-4">
            {(['1K', '2K', '4K'] as ImageSize[]).map(sz => (
              <button
                key={sz}
                onClick={() => setSize(sz)}
                className={`flex-1 py-3 rounded-xl border-2 transition font-bold ${size === sz ? 'bg-purple-600 border-purple-600 text-white' : 'bg-white border-purple-200 text-purple-400 hover:border-purple-400'}`}
                disabled={loading}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleCreate}
          disabled={loading || !prompt}
          className={`w-full py-4 rounded-2xl text-xl font-bold text-white transition transform active:scale-95 ${loading ? 'bg-gray-400 cursor-not-allowed' : 'magic-gradient hover:shadow-lg shadow-purple-500/50'}`}
        >
          {loading ? (
            <div className="flex items-center justify-center">
              <i className="fas fa-magic fa-spin mr-3"></i> {status}
            </div>
          ) : 'Create Magic Story!'}
        </button>
      </div>
    </div>
  );
};

export default StoryCreator;
