# 🔧 Historical Data Troubleshooting Guide

## Issue: Past Data Not Showing / "Error computing comparison data"

### Quick Diagnosis Steps ✅

1. **Check Browser Console**
   - Press `F12` → Console tab
   - Look for red error messages
   - Common errors: CORS, network failures, API timeouts

2. **Verify Internet Connection**
   - Historical data requires live API calls
   - Test: OpenAQ API `https://api.openaq.org/v2/measurements?limit=1`

3. **Confirm Location Selection**
   - Must have selected a location via search or double-click
   - Check "Found in" shows correct location

## 🚫 **Diagnostic Solutions**

### **Solution 1: Browser Console Errors**

**Common Console Errors:**
```javascript
// CORS Error
Access to fetch at 'https://api.openaq.org/...' from origin 'file://' 
has been blocked by CORS policy

// Network Error  
Failed to fetch: TypeError: Failed to fetch

// API Error
OpenAQ history failed: 404 (Not Found)
```

**Fixes:**
- **Use Local Server**: Run `python -m http.server 8000` or `npm run dev`
- **Check Network**: Ensure stable internet connection
- **Browser Security**: Disable CORS for file:// (Chrome: `--disable-web-security`)

### **Solution 2: API Connectivity Issues**

**Test APIs Manually:**
```bash
# Test OpenAQ (should return JSON)
curl "https://api.openaq.org/v2/measurements?limit=1"

# Test WAQI (requires token)
curl "https://api.waqi.info/feed/geo:40.7128;-74.0060/?token=YOUR_TOKEN"
```

**API Response Expected:**
```json
{
  "meta": {
    "name": "openaq-api",
    "license": "CC BY 4.0",
    "website": "https://docs.openaq.org/",
    "found": 1
  },
  "results": [...]
}
```

### **Solution 3: Date Range Issues**

**Festival Preset Problems:**
- Ensure festival dates are in the past
- Check date format: YYYY-MM-DD
- Verify dates are within data availability range

**Custom Range Issues:**
- Select reasonable date ranges (< 1 year ago)
- Ensure "from" date is before "to" date
- Use dates when air quality monitoring existed

### **Solution 4: Location Data Availability**

**OpenAQ Coverage:**
- Major cities: Usually have data
- Rural areas: May have limited coverage
- Check at: https://openaq.org/#/locations

**Data Availability:**
- Asian cities: Extensive coverage
- European cities: Good coverage  
- African cities: Variable coverage
- Remote areas: Limited or no data

## 🛠️ **Manual Debugging**

### **Step 1: Enable Debug Mode**
```javascript
// Open browser console and run:
window.DEBUG_HISTORICAL_DATA = true;

// This will show detailed API calls and responses
```

### **Step 2: Test Individual APIs**
```javascript
// Test OpenAQ directly
OpenAQAPI.getLatestAround({lng: 72.8777, lat: 19.0760, radiusKm: 25})
  .then(data => console.log('OpenAQ Success:', data))
  .catch(error => console.log('OpenAQ Error:', error));

// Test WAQI directly  
WaqiAPI.byPoint(72.8777, 19.0760)
  .then(data => console.log('WAQI Success:', data))
  .catch(error => console.log('WAQI Error:', error));
```

### **Step 3: Check Historical Data Availability**
```javascript
// Check what data is available for location
OpenAQAPI.getAvailableData({lng: 72.8777, lat: 19.0760})
  .then(data => {
    console.log('Available Data:', data);
    console.log('Earliest date:', data.earliest);
    console.log('Parameters:', data.parameters);
  });
```

## 🎯 **Fallback Solutions**

### **Demo Mode (Current Implementation)**
When real APIs fail, the app shows:
- ✅ **Realistic Demo Data**: Location-aware simulation
- ✅ **Educational Examples**: Typical festival vs current patterns  
- ✅ **API Instructions**: Guide to fix connectivity
- ✅ **Error Details**: Specific failure reasons

### **Mock Data Features:**
- **Location Aware**: Indian locations show higher festival peaks
- **Seasonal Patterns**: Realistic air quality variations
- **Multiple Pollutants**: PM2.5, PM10, AQI calculations
- **Visual Indicators**: Color-coded air quality categories

## 📊 **Expected Demo Results**

### **Indian Festival Location (Mumbai):**
```
Festival Period: AQI 180-240 (Unhealthy)
Current Period: AQI 80-120 (Moderate)  
Change: +100 AQI (+125%)
Pattern: Significant improvement post-festival
```

### **Global Location:**
```
Festival Period: AQI 120-160 (Unhealthy for Sensitive)
Current Period: AQI 80-120 (Moderate)
Change: +40 AQI (+50%)
Pattern: Moderate seasonal variation
```

## 🔄 **Getting Real Data Working**

### **Required Setup:**

1. **Local Web Server** (Required)
   ```bash
   # Python 3
   python -m http.server 8000
   
   # Node.js
   npx serve .
   
   # PHP
   php -S localhost:8000
   ```

2. **Stable Internet Connection**
   - APIs require external connectivity
   - Check firewall/proxy settings
   - Verify no VPN blocking

3. **Optional API Keys** (For Enhanced Data)
   ```javascript
   // Add to window.env (optional):
   WAQI_TOKEN: 'your_waqi_token_here'
   OPENWEATHER_KEY: 'your_openweather_key_here'
   ```

### **API Registration:**

**WAQI (World Air Quality Index):**
- Registration: https://aqicn.org/api/
- Free tier: 500 calls/month
- Purpose: Real-time AQI data

**OpenWeatherMap:**
- Registration: https://openweathermap.org/api
- Free tier: 1M calls/month  
- Purpose: Historical weather context

**OpenAQ (No Registration Required):**
- Free unlimited access
- Global air quality database
- Primary historical data source

## 🚀 **Advanced Troubleshooting**

### **Network Issues:**
```bash
# Check DNS resolution
nslookup api.openaq.org

# Test connectivity
ping api.openaq.org

# Check firewall
telnet api.openaq.org 443
```

### **Browser Issues:**
- **Clear Cache**: Ctrl+Shift+R (hard refresh)
- **Disable Extensions**: Test in incognito mode
- **Update Browser**: Use latest Chrome/Firefox/Edge
- **Enable JavaScript**: Ensure JS is not blocked

### **Development Tools:**
```javascript
// Monitor network requests
window.addEventListener('load', () => {
  console.log('Network requests:', performance.getEntriesByType('navigation'));
});

// Check API responses
fetch('https://api.openaq.org/v2/measurements?limit=1')
  .then(r => r.json())
  .then(d => console.log('OpenAQ Response:', d));
```

## 📝 **Reporting Issues**

When reporting problems, include:

1. **Console Errors**: Copy full error messages
2. **Location**: City/country coordinates being tested
3. **Date Range**: Festival dates being compared  
4. **Browser**: Version and type
5. **Environment**: Local server vs file://
6. **Network**: Any VPN/proxy/firewall

## 🎯 **Quick Fix Checklist**

- [ ] ✅ Running on local web server (not file://)
- [ ] ✅ Stable internet connection  
- [ ] ✅ Valid location selected
- [ ] ✅ Festival dates set (past dates)
- [ ] ✅ Browser console shows no errors
- [ ] ✅ APIs responding manually (OpenAQ)
- [ ] ✅ Cached data cleared (Ctrl+Shift+R)

---

**Most Common Fix:** The majority of "past data not showing" issues are resolved by running the application on a local web server instead of opening the HTML file directly in the browser. The browser's CORS policy blocks external API calls from file:// URLs.
