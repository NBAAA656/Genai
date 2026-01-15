
import React, { useState, useEffect, useRef } from 'react';
import { Story, ImageSize } from '../types';
import { GeminiService } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils';

interface Props {
  initialStory: Story;
  imageSize: ImageSize;
  onBack: () => void;
}

const StoryViewer: React.FC<Props> = ({ initialStory, imageSize, onBack }) => {
  const [story, setStory] = useState(initialStory);
  const [currentPage, setCurrentPage] = useState(0);
  const [loadingImage, setLoadingImage] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const currentPageData = story.pages[currentPage];

  useEffect(() => {
    // If the next page's image isn't loaded, load it
    const loadNextImages = async () => {
      if (currentPage + 1 < story.pages.length && !story.pages[currentPage + 1].imageUrl) {
        try {
          const url = await GeminiService.generateIllustration(story.pages[currentPage + 1].imagePrompt, imageSize);
          const newStory = { ...story };
          newStory.pages[currentPage + 1].imageUrl = url;
          setStory(newStory);
        } catch (e) {
          console.error("Failed to preload image", e);
        }
      }
    };
    loadNextImages();
  }, [currentPage, story, imageSize]);

  const stopReading = () => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current = null;
    }
    setIsReading(false);
  };

  const handleRead = async () => {
    if (isReading) {
      stopReading();
      return;
    }

    try {
      setIsReading(true);
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      }

      const base64Audio = currentPageData.audioData || await GeminiService.speak(currentPageData.text);
      
      // Cache the audio
      if (!currentPageData.audioData) {
        const newStory = { ...story };
        newStory.pages[currentPage].audioData = base64Audio;
        setStory(newStory);
      }

      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        audioContextRef.current,
        24000,
        1
      );

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => setIsReading(false);
      audioSourceRef.current = source;
      source.start();
    } catch (err) {
      console.error(err);
      setIsReading(false);
    }
  };

  const goToPage = (idx: number) => {
    stopReading();
    setCurrentPage(idx);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <div className="flex justify-between items-center mb-6">
        <button onClick={onBack} className="text-purple-600 hover:underline">
          <i className="fas fa-home mr-2"></i> Home
        </button>
        <h1 className="text-2xl md:text-3xl font-bold text-purple-900 text-center flex-1">{story.title}</h1>
      </div>

      <div className="bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Side: Illustration */}
        <div className="relative aspect-square bg-purple-50 flex items-center justify-center overflow-hidden">
          {currentPageData.imageUrl ? (
            <img src={currentPageData.imageUrl} alt="Illustration" className="w-full h-full object-cover" />
          ) : (
            <div className="text-center p-8">
              <i className="fas fa-palette fa-spin text-4xl text-purple-300 mb-4"></i>
              <p className="text-purple-400">Painting magic...</p>
            </div>
          )}
          
          <div className="absolute top-4 right-4 bg-white/80 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-purple-600">
             Page {currentPage + 1} of {story.pages.length}
          </div>
        </div>

        {/* Right Side: Text & Controls */}
        <div className="p-8 flex flex-col justify-between min-h-[400px]">
          <div>
            <p className="text-xl md:text-2xl leading-relaxed text-gray-800 font-medium italic mb-8">
              "{currentPageData.text}"
            </p>
          </div>

          <div className="space-y-6">
            <button
              onClick={handleRead}
              className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 text-lg font-bold transition ${isReading ? 'bg-pink-100 text-pink-600' : 'bg-purple-100 text-purple-600 hover:bg-purple-200'}`}
            >
              <i className={`fas ${isReading ? 'fa-stop-circle' : 'fa-volume-up'}`}></i>
              {isReading ? 'Stop Reading' : 'Read to Me!'}
            </button>

            <div className="flex gap-4">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 0}
                className="flex-1 py-4 bg-gray-100 text-gray-700 rounded-2xl font-bold disabled:opacity-30"
              >
                <i className="fas fa-chevron-left mr-2"></i> Previous
              </button>
              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === story.pages.length - 1}
                className="flex-1 py-4 bg-purple-600 text-white rounded-2xl font-bold hover:bg-purple-700 disabled:opacity-30"
              >
                Next <i className="fas fa-chevron-right ml-2"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-center mt-8 gap-2">
        {story.pages.map((_, idx) => (
          <button
            key={idx}
            onClick={() => goToPage(idx)}
            className={`w-3 h-3 rounded-full transition-all ${currentPage === idx ? 'bg-purple-600 w-8' : 'bg-purple-200'}`}
          />
        ))}
      </div>
    </div>
  );
};

export default StoryViewer;
