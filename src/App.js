import React, { useState, useCallback } from 'react';
import './App.css';
import FileUpload from './components/FileUpload';
import ChatChart from './components/ChatChart';
import ActiveUsersList from './components/ActiveUsersList';
import { parseWhatsAppChat, processChatData } from './utils/chatParser';

/**
 * Main App Component
 * WhatsApp Chat Analyzer Tool
 */
function App() {
  const [chartData, setChartData] = useState([]);
  const [highlyActiveUsers, setHighlyActiveUsers] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [hasData, setHasData] = useState(false);

  /**
   * Handles file selection and processes the chat data
   */
  const handleFileSelect = useCallback((fileContent) => {
    if (!fileContent || fileContent.trim().length === 0) {
      setError('The file appears to be empty. Please upload a valid WhatsApp chat export.');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setHasData(false);

    try {
      // Parse the WhatsApp chat file
      const parsedData = parseWhatsAppChat(fileContent);

      // Validate parsed data
      if (!parsedData.messages || parsedData.messages.length === 0) {
        throw new Error('No messages found in the file. Please ensure this is a valid WhatsApp chat export.');
      }

      // Process the data to get statistics
      const processedData = processChatData(parsedData);

      // Update state with processed data
      setChartData(processedData.chartData);
      setHighlyActiveUsers(processedData.highlyActiveUsers);
      setHasData(true);
    } catch (err) {
      console.error('Error processing chat file:', err);
      setError(
        err.message || 
        'An error occurred while processing the file. Please ensure it is a valid WhatsApp chat export.'
      );
      setChartData([]);
      setHighlyActiveUsers([]);
      setHasData(false);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  /**
   * Resets the application state
   */
  const handleReset = () => {
    setChartData([]);
    setHighlyActiveUsers([]);
    setHasData(false);
    setError(null);
  };

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <h1>📱 WhatsApp Chat Analyzer</h1>
          <p>Analyze your WhatsApp group chat activity and engagement</p>
        </div>
      </header>

      <main className="app-main">
        {!hasData ? (
          <div className="upload-section">
            <FileUpload 
              onFileSelect={handleFileSelect} 
              isProcessing={isProcessing}
            />
            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                <p>{error}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="results-section">
            <div className="results-header">
              <h2>Analysis Results</h2>
              <button className="reset-button" onClick={handleReset}>
                Upload New File
              </button>
            </div>

            <div className="results-content">
              <div className="chart-section">
                <ChatChart data={chartData} />
              </div>

              <div className="users-section">
                <ActiveUsersList users={highlyActiveUsers} />
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>Export your WhatsApp group chat from WhatsApp → More options → Export chat</p>
      </footer>
    </div>
  );
}

export default App;
