/**
 * WhatsApp Chat Parser Utility
 * Parses WhatsApp chat export files and extracts relevant data
 */

/**
 * Parses a WhatsApp chat export file
 * @param {string} fileContent - The raw text content of the WhatsApp export file
 * @returns {Object} Parsed chat data with messages, users, and events
 */
export const parseWhatsAppChat = (fileContent) => {
  const lines = fileContent.split('\n');
  const messages = [];
  const joinEvents = [];
  const userActivity = new Map(); // Map<date, Set<username>>
  
  // Patterns for different WhatsApp export formats
  // Format 1: "MM/DD/YY, HH:MM - User Name: Message"
  // Format 2: "DD/MM/YY, HH:MM - User Name: Message"
  // Format 3: "MM/DD/YYYY, HH:MM AM/PM - User Name: Message"
  const messagePattern = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s(\d{1,2}:\d{2}(?:\s[ap]m)?)\s-\s(.+?):\s(.+)$/i;
  
  // Pattern for system messages (join events)
  // Matches: "3/20/21, 2:20 PM - +91 16 91994 created group..."
  // Matches: "3/30/21, 1:23 PM - +91 16 91994 added you"
  // Matches: "3/30/21, 1:23 PM - +91 16 91994 added Nipun Lm"
  const joinPattern = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s(\d{1,2}:\d{2}(?:\s[ap]m)?)\s-\s(.+?)\s(?:joined|created group)/i;
  const addedPattern = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s(\d{1,2}:\d{2}(?:\s[ap]m)?)\s-\s(.+?)\sadded\s(.+?)$/i;
  
  let currentMessage = null;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Try to match a message pattern
    const messageMatch = line.match(messagePattern);
    const joinMatch = line.match(joinPattern);
    const addedMatch = line.match(addedPattern);
    
    if (messageMatch) {
      // Save previous message if exists
      if (currentMessage) {
        messages.push(currentMessage);
      }
      
      const [, dateStr, timeStr, username, messageText] = messageMatch;
      const date = parseDate(dateStr);
      
      if (date) {
        currentMessage = {
          date,
          dateStr,
          time: timeStr,
          username: username.trim(),
          message: messageText.trim(),
          timestamp: parseTimestamp(dateStr, timeStr)
        };
        
        // Track user activity
        const dateKey = formatDateKey(date);
        if (!userActivity.has(dateKey)) {
          userActivity.set(dateKey, new Set());
        }
        userActivity.get(dateKey).add(username.trim());
      }
    } else if (joinMatch || addedMatch) {
      // Save previous message if exists
      if (currentMessage) {
        messages.push(currentMessage);
        currentMessage = null;
      }
      
      const match = joinMatch || addedMatch;
      const [, dateStr, timeStr, user1, user2] = match;
      const date = parseDate(dateStr);
      
      if (date) {
        // For "added" events, user2 is the person who was added
        // For "joined" events, user1 is the person who joined
        const joinEvent = {
          date,
          dateStr,
          time: timeStr,
          user: addedMatch ? (user2 || user1) : user1,
          type: addedMatch ? 'added' : 'joined',
          timestamp: parseTimestamp(dateStr, timeStr)
        };
        joinEvents.push(joinEvent);
      }
    } else if (currentMessage) {
      // Continuation of previous message (multi-line message)
      currentMessage.message += '\n' + line;
    }
  }
  
  // Don't forget the last message
  if (currentMessage) {
    messages.push(currentMessage);
  }
  
  return {
    messages,
    joinEvents,
    userActivity
  };
};

/**
 * Parses timestamp from date and time strings
 * @param {string} dateStr - Date string
 * @param {string} timeStr - Time string
 * @returns {Date} Parsed date object
 */
const parseTimestamp = (dateStr, timeStr) => {
  const date = parseDate(dateStr);
  if (!date) return new Date();
  
  const timeMatch = timeStr.match(/(\d{1,2}):(\d{2})(?:\s([ap]m))?/i);
  if (timeMatch) {
    let hours = parseInt(timeMatch[1], 10);
    const minutes = parseInt(timeMatch[2], 10);
    const ampm = timeMatch[3];
    
    if (ampm) {
      if (ampm.toLowerCase() === 'pm' && hours !== 12) {
        hours += 12;
      } else if (ampm.toLowerCase() === 'am' && hours === 12) {
        hours = 0;
      }
    }
    
    date.setHours(hours, minutes, 0, 0);
  }
  
  return date;
};

/**
 * Parses date string in various formats
 * @param {string} dateStr - Date string in format MM/DD/YY or DD/MM/YY
 * @returns {Date|null} Parsed date or null if invalid
 */
const parseDate = (dateStr) => {
  if (!dateStr) return null;
  
  const parts = dateStr.split('/');
  if (parts.length !== 3) return null;
  
  let month, day, year;
  
  // Try MM/DD/YY format first
  month = parseInt(parts[0], 10);
  day = parseInt(parts[1], 10);
  year = parseInt(parts[2], 10);
  
  // Adjust year (assume 20xx for 2-digit years)
  if (year < 100) {
    year += 2000;
  }
  
  // Validate date
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    // Try DD/MM/YY format
    const tempDay = month;
    month = day;
    day = tempDay;
  }
  
  try {
    const date = new Date(year, month - 1, day);
    if (isNaN(date.getTime())) return null;
    return date;
  } catch (e) {
    return null;
  }
};

/**
 * Formats date to YYYY-MM-DD key
 * @param {Date|string} date - Date object or date string
 * @returns {string} Formatted date string
 */
const formatDateKey = (date) => {
  if (typeof date === 'string') return date;
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Gets the last 7 days from the most recent date in the chat
 * @param {Array} messages - Array of message objects
 * @param {Array} joinEvents - Array of join event objects
 * @returns {Array} Array of date strings for the last 7 days
 */
export const getLast7Days = (messages, joinEvents) => {
  const allDates = [
    ...messages.map(m => m.timestamp),
    ...joinEvents.map(e => e.timestamp)
  ].filter(d => d && !isNaN(d.getTime()));
  
  if (allDates.length === 0) return [];
  
  const latestDate = new Date(Math.max(...allDates));
  const last7Days = [];
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(latestDate);
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);
    last7Days.push(formatDateKey(date));
  }
  
  return last7Days;
};

/**
 * Processes chat data to get daily statistics for the last 7 days
 * @param {Object} parsedData - Parsed chat data from parseWhatsAppChat
 * @returns {Object} Processed data with daily stats and active users list
 */
export const processChatData = (parsedData) => {
  const { messages, joinEvents, userActivity } = parsedData;
  const last7Days = getLast7Days(messages, joinEvents);
  
  // Initialize daily stats
  const dailyStats = {};
  last7Days.forEach(date => {
    dailyStats[date] = {
      activeUsers: new Set(),
      newUsers: 0
    };
  });
  
  // Process messages for active users
  messages.forEach(msg => {
    const dateKey = formatDateKey(msg.date);
    if (dailyStats[dateKey]) {
      dailyStats[dateKey].activeUsers.add(msg.username);
    }
  });
  
  // Process join events for new users
  joinEvents.forEach(event => {
    const dateKey = formatDateKey(event.date);
    if (dailyStats[dateKey]) {
      dailyStats[dateKey].newUsers++;
    }
  });
  
  // Convert to chart data format
  const chartData = last7Days.map(date => {
    const dayName = getDayName(date);
    return {
      date,
      day: dayName,
      activeUsers: dailyStats[date].activeUsers.size,
      newUsers: dailyStats[date].newUsers
    };
  });
  
  // Find users active for 4+ days in last 7 days
  const userActiveDays = new Map();
  
  last7Days.forEach(date => {
    const activeUsers = dailyStats[date].activeUsers;
    activeUsers.forEach(username => {
      if (!userActiveDays.has(username)) {
        userActiveDays.set(username, new Set());
      }
      userActiveDays.get(username).add(date);
    });
  });
  
  const highlyActiveUsers = Array.from(userActiveDays.entries())
    .filter(([username, dates]) => dates.size >= 4)
    .map(([username, dates]) => ({
      username,
      activeDays: dates.size,
      dates: Array.from(dates).sort()
    }))
    .sort((a, b) => b.activeDays - a.activeDays);
  
  return {
    chartData,
    highlyActiveUsers,
    dailyStats
  };
};

/**
 * Formats date key to readable day name
 * @param {string} dateKey - Date key in YYYY-MM-DD format
 * @returns {string} Formatted day name (e.g., "Oct 29")
 */
const getDayName = (dateKey) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${monthNames[date.getMonth()]} ${date.getDate()}`;
};

/**
 * Exported formatDateKey function
 * Formats date to YYYY-MM-DD key
 * @param {Date|string} date - Date object or date string
 * @returns {string} Formatted date string
 */
export { formatDateKey };
