import React, { useState } from 'react';
import { Shield, AlertCircle, CheckCircle, Loader2, MessageSquare } from 'lucide-react';

// Toast Component
const Toast = ({ message, type, onClose }) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`fixed top-4 right-4 p-4 rounded-lg shadow-lg flex items-center gap-3 transition-all duration-300 ease-out ${
      type === 'error' ? 'bg-red-500' : type === 'success' ? 'bg-green-500' : 'bg-blue-500'
    } text-white max-w-md z-50`}>
      {type === 'error' && <AlertCircle size={20} />}
      {type === 'success' && <CheckCircle size={20} />}
      <span className="flex-1">{message}</span>
      <button onClick={onClose} className="hover:opacity-80">✕</button>
    </div>
  );
};

export default function FakeReviewDetector() {
  const [review, setReview] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  const analyzeReview = async () => {
    if (!review.trim()) {
      showToast('Please enter a review to analyze', 'error');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      // Using your custom API
      const response = await fetch('http://127.0.0.1:5000/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          review: review
        })
      });

      const data = await response.json();

      // Transform the API response to match our UI format
      const analysis = {
        isFake: data.prediction.toLowerCase() === 'fake',
        confidence: data.prediction.toLowerCase() === 'fake' ? 85 : 15,
        reason: data.prediction.toLowerCase() === 'fake' 
          ? 'The review has been classified as fake by the detection model.'
          : 'The review appears to be genuine based on the detection model.',
        indicators: data.prediction.toLowerCase() === 'fake'
          ? ['Detected patterns typical of fake reviews', 'Language analysis suggests inauthenticity', 'Content structure raises flags']
          : ['Natural language patterns detected', 'Authentic writing style', 'Credible content structure']
      };

      setResult(analysis);
      showToast('Review analyzed successfully!', 'success');
    } catch (error) {
      console.error('Analysis error:', error);
      showToast('Failed to analyze review. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Shield className="w-16 h-16 text-indigo-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Fake Review Detector
          </h1>
          <p className="text-gray-600">
            Analyze reviews using AI to detect potential fake or misleading content
          </p>
        </div>

        {/* Input Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Enter Review Text
          </label>
          <div className="relative">
            <MessageSquare className="absolute left-3 top-3 text-gray-400" size={20} />
            <textarea
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Paste the review you want to analyze here..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              rows={6}
            />
          </div>
          <div className="flex justify-between items-center mt-4">
            <span className="text-sm text-gray-500">
              {review.length} characters
            </span>
            <button
              onClick={analyzeReview}
              disabled={loading || !review.trim()}
              className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Analyzing...
                </>
              ) : (
                <>
                  <Shield size={20} />
                  Analyze Review
                </>
              )}
            </button>
          </div>
        </div>

        {/* Results Section */}
        {result && (
          <div className="bg-white rounded-xl shadow-lg p-6 transition-all duration-400 ease-out opacity-100 transform translate-y-0">
            <div className="flex items-start gap-4 mb-6">
              <div className={`p-3 rounded-full ${
                result.isFake ? 'bg-red-100' : 'bg-green-100'
              }`}>
                {result.isFake ? (
                  <AlertCircle className="text-red-600" size={32} />
                ) : (
                  <CheckCircle className="text-green-600" size={32} />
                )}
              </div>
              <div className="flex-1">
                <h2 className={`text-2xl font-bold mb-2 ${
                  result.isFake ? 'text-red-600' : 'text-green-600'
                }`}>
                  {result.isFake ? 'Likely Fake Review' : 'Likely Genuine Review'}
                </h2>

                <p className="text-gray-700 leading-relaxed">{result.reason}</p>
              </div>
            </div>

            {/* Indicators */}
            <div className="border-t pt-4">
              <h3 className="font-semibold text-gray-800 mb-3">Key Indicators:</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {result.indicators.map((indicator, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-sm">
                    <span className="text-indigo-600 mt-1">•</span>
                    <span className="text-gray-700">{indicator}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>


    </div>
  );
}