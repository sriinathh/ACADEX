import React, { useState, useEffect } from 'react';
import { FaPlay, FaClock, FaCheckCircle, FaEye, FaArrowRight } from 'react-icons/fa';
import { getRecommendedVideos, trackVideoProgress } from '../../api/studentApi';

export default function VideoPlayer({ topic, initialVideo }) {
  const [currentVideo, setCurrentVideo] = useState(initialVideo);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (topic) {
      fetchRecommendations();
    }
  }, [topic]);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const videos = await getRecommendedVideos(topic);
      setRecommendations(videos || []);
    } catch (err) {
      console.error('Error fetching video recommendations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleVideoSelect = async (video) => {
    setCurrentVideo(video);
    setProgress(video.progress || 0);
  };

  const handleProgressUpdate = async (videoProgress) => {
    if (currentVideo) {
      try {
        await trackVideoProgress(currentVideo.id, {
          currentTime: videoProgress,
          duration: currentVideo.duration || 100,
          completed: videoProgress >= 90,
        });
        setProgress(videoProgress);
      } catch (err) {
        console.error('Error tracking video progress:', err);
      }
    }
  };

  if (!currentVideo && recommendations.length === 0 && !loading) {
    return (
      <div className="bg-white rounded-xl p-8 shadow-sm text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <FaPlay className="text-gray-400 text-2xl" />
        </div>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">No Videos Available</h3>
        <p className="text-gray-600 text-sm">
          Video recommendations will appear here based on your learning path
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-500 to-pink-600 p-6 text-white">
        <h2 className="text-2xl font-bold mb-2">Video Learning</h2>
        <p className="text-purple-100 text-sm">
          {topic ? `Recommended videos for ${topic}` : 'Personalized video recommendations'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
        {/* Main Video Player */}
        <div className="lg:col-span-2">
          {currentVideo ? (
            <div className="space-y-4">
              <div className="relative bg-gray-900 rounded-xl overflow-hidden aspect-video">
                {currentVideo.embedUrl ? (
                  <iframe
                    src={currentVideo.embedUrl}
                    className="w-full h-full"
                    allowFullScreen
                    title={currentVideo.title}
                  />
                ) : currentVideo.videoUrl ? (
                  <video
                    src={currentVideo.videoUrl}
                    controls
                    className="w-full h-full"
                    onTimeUpdate={(e) => {
                      const progress = (e.target.currentTime / e.target.duration) * 100;
                      handleProgressUpdate(progress);
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <FaPlay className="text-white text-6xl opacity-50" />
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">{currentVideo.title}</h3>
                <p className="text-sm text-gray-600 mb-4">{currentVideo.description}</p>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2 text-sm">
                    <span className="text-gray-600">Your Progress</span>
                    <span className="font-semibold text-blue-600">{Math.round(progress)}%</span>
                  </div>
                  <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-purple-600 h-full transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                {/* Video Stats */}
                <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                  {currentVideo.duration && (
                    <div className="flex items-center">
                      <FaClock className="mr-2" />
                      {currentVideo.duration}
                    </div>
                  )}
                  {currentVideo.views !== undefined && (
                    <div className="flex items-center">
                      <FaEye className="mr-2" />
                      {currentVideo.views} views
                    </div>
                  )}
                  {progress >= 90 && (
                    <div className="flex items-center text-green-600 font-medium">
                      <FaCheckCircle className="mr-2" />
                      Completed
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-100 rounded-xl aspect-video flex items-center justify-center">
              <p className="text-gray-500">Select a video to start learning</p>
            </div>
          )}
        </div>

        {/* Recommendations Sidebar */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-800 flex items-center">
            <FaArrowRight className="mr-2 text-purple-600" />
            Recommended for You
          </h3>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse bg-gray-100 rounded-lg h-24" />
              ))}
            </div>
          ) : recommendations.length > 0 ? (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {recommendations.map((video) => (
                <div
                  key={video.id}
                  className={`bg-gray-50 border-2 rounded-lg p-3 cursor-pointer transition-all hover:shadow-md ${
                    currentVideo?.id === video.id ? 'border-purple-400 bg-purple-50' : 'border-gray-200'
                  }`}
                  onClick={() => handleVideoSelect(video)}
                >
                  <div className="flex space-x-3">
                    <div className="relative flex-shrink-0">
                      <div className="w-20 h-14 bg-gray-900 rounded overflow-hidden">
                        {video.thumbnail ? (
                          <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <FaPlay className="text-white text-sm" />
                          </div>
                        )}
                      </div>
                      {video.progress && video.progress > 0 && (
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-300">
                          <div
                            className="h-full bg-purple-600"
                            style={{ width: `${video.progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-gray-800 line-clamp-2 mb-1">
                        {video.title}
                      </h4>
                      <div className="flex items-center text-xs text-gray-500 space-x-2">
                        {video.duration && (
                          <span className="flex items-center">
                            <FaClock className="mr-1" /> {video.duration}
                          </span>
                        )}
                        {video.progress >= 90 && (
                          <FaCheckCircle className="text-green-500" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 text-sm">
              No recommendations available
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
