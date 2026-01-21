import React, { useState, useEffect, useRef } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

/**
 * ChatChart Component
 * Displays a bar chart showing active users (blue) and new users (orange) per day
 */
const ChatChart = ({ data }) => {
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 400 });

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const width = containerRef.current.offsetWidth || 800;
        setDimensions({ width, height: 400 });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="chart-container empty">
        <p>No data available. Please upload a WhatsApp chat file.</p>
      </div>
    );
  }

  return (
    <div className="chart-container" ref={containerRef}>
      <h2>Daily Activity Overview (Last 7 Days)</h2>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <BarChart
          width={dimensions.width}
          height={dimensions.height}
          data={data}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis 
            dataKey="day" 
            tick={{ fill: '#333', fontSize: 12 }}
          />
          <YAxis 
            tick={{ fill: '#333', fontSize: 12 }}
            label={{ value: 'Number of Users', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#fff', 
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          />
          <Legend 
            wrapperStyle={{ paddingTop: '20px' }}
          />
          <Bar 
            dataKey="activeUsers" 
            name="Users Messaging Each Day"
            fill="#007bff" 
            radius={[4, 4, 0, 0]}
          />
          <Bar 
            dataKey="newUsers" 
            name="Users Joining Each Day"
            fill="#fd7e14" 
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </div>
    </div>
  );
};

export default ChatChart;
