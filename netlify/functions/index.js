// netlify/functions/book-seat.js
const axios = require("axios");

class VizmoSeatBooker {
  constructor(email, password) {
    this.email = email;
    this.password = password;
    this.sessionToken = null;
    this.userInfo = null;
  }

  // Get next working day (skips weekends, books for tomorrow if after 6 PM today)
  getBookingDate() {
    const now = new Date();
    const currentHour = now.getHours();
    
    // If it's after 6 PM, book for next working day
    if (currentHour >= 18) {
      now.setDate(now.getDate() + 1);
    }
     
    // Skip weekends
    while (now.getDay() === 0 || now.getDay() === 6) {
      now.setDate(now.getDate() + 1);
    }
    
    return now.toISOString().split("T")[0] + "T01:30:00.000Z";
  }

  async login() {
    try {
      console.log("🔐 Attempting login...");
      
      const loginResponse = await axios.post(
        "https://server.vizmo.in/vms/login",
        {
          "username": this.email,
          "password": this.password,
          "_ApplicationId": "kKf4XxPx8SyIEHPLozWfCIop6NiwdnlI",
          "_JavaScriptKey": "ak7sfBa8TSutbD0aoYy51ILBrIB8l8mf",
          "_ClientVersion": "js6.1.1-1",
          "_InstallationId": "081fab78-7694-43d5-888d-253011724249"
        },
        {
          headers: {
            "accept": "*/*",
            "accept-language": "en-US,en;q=0.9",
            "content-type": "text/plain",
            "origin": "https://portal.vizmo.in",
            "priority": "u=1, i",
            "referer": "https://portal.vizmo.in/",
            "sec-ch-ua": '"Chromium";v="140", "Not-A(Brand";v="24", "Google Chrome";v="140"',
            "sec-ch-ua-mobile": "?0",
            "sec-ch-ua-platform": '"Windows"',
            "sec-fetch-dest": "empty",
            "sec-fetch-mode": "cors",
            "sec-fetch-site": "same-site",
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari"
          }
        }
      );

      this.sessionToken = loginResponse.data.sessionToken;
      this.userInfo = loginResponse.data;
      
      console.log("✅ Login successful!");
      return true;
    } catch (error) {
      console.error("❌ Login failed:", error.response?.data || error.message);
      throw new Error(`Login failed: ${error.response?.data || error.message}`);
    }
  }

  async bookSeat() {
    const bookingDate = this.getBookingDate();
    console.log('📅 Booking seat for date:', bookingDate);
    
    // Login first
    await this.login();

    try {
      const response = await axios.post(
        "https://server.vizmo.in/vms/classes/DeskBooking",
        {
          "assignedTo": {
            "pointer": { "__type": "Pointer", "className": "Employee", "objectId": "tpCpfytyrSuOki4CbUnt" },
            "name": "Arun Jain",
            "email": "arun.jain@motherson.com",
            "phone": null
          },
          "desk": {
            "name": "02F-122",
            "pointer": { "__type": "Pointer", "className": "Desk", "objectId": "dGzatBQW2pqyLlix48HO" },
            "floor": "Old Building Second Floor"
          },
          "createdBy": {
            "pointer": { "__type": "Pointer", "className": "_User", "objectId": "ElaIRmXLYKHhmZRx4YSB" },
            "name": "Arun Jain",
            "email": "arun.jain@motherson.com"
          },
          "recurrence": {
            "pattern": { "type": "day", "interval": 1 },
            "range": {
              "type": "numbered",
              "startDate": { "__type": "Date", "iso": bookingDate },
              "numberOfOccurrences": 1,
              "endDate": null
            }
          },
          "duration": 36000000,
          "company": { "__type": "Pointer", "className": "Company", "objectId": "ulebyVjJc8pmDA5hRGf9" },
          "location": { "__type": "Pointer", "className": "Location", "objectId": "DYz4X32VMbdNEBv0Pj7m" },
          "_ApplicationId": "kKf4XxPx8SyIEHPLozWfCIop6NiwdnlI",
          "_JavaScriptKey": "ak7sfBa8TSutbD0aoYy51ILBrIB8l8mf",
          "_ClientVersion": "js6.1.1-1",
          "_InstallationId": "081fab78-7694-43d5-888d-253011724249",
          "_SessionToken": this.sessionToken
        },
        {
          headers: {
            "Content-Type": "application/json"
          }
        }
      );

      console.log("✅ Seat booked successfully!");
      return {
        success: true,
        message: `Seat 02F-122 booked successfully for ${bookingDate.split('T')[0]}`,
        data: response.data,
        bookingDate: bookingDate
      };
    } catch (error) {
      console.error("❌ Booking failed:", error.response?.data || error.message);
      throw new Error(`Booking failed: ${error.response?.data?.error || error.message}`);
    }
  }
}

// Netlify Function Handler
exports.handler = async (event, context) => {
  const startTime = Date.now();
  
  // Set CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  // Handle OPTIONS request for CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: ''
    };
  }

  try {
    console.log(`🚀 Seat booking function triggered at ${new Date().toISOString()}`);
    
    // Get credentials from environment variables
    const EMAIL = process.env.VIZMO_EMAIL || "arun.jain@motherson.com";
    const PASSWORD = process.env.VIZMO_PASSWORD || "Arun####2704";
    
    const booker = new VizmoSeatBooker(EMAIL, PASSWORD);
    const result = await booker.bookSeat();
    
    const duration = Date.now() - startTime;
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: result.message,
        bookingDate: result.bookingDate,
        timestamp: new Date().toISOString(),
        duration_ms: duration,
        data: result.data
      })
    };
    
  } catch (error) {
    const duration = Date.now() - startTime;
    
    console.error("❌ Function error:", error.message);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
        duration_ms: duration
      })
    };
  }
};
