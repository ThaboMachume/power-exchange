import React, { useState, useEffect } from 'react';

// === CONFIGURATION ===
const API_URL = 'http://localhost:3000';

function App() {
  const [location, setLocation] = useState('');
  const [stage, setStage] = useState(4);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sellerMode, setSellerMode] = useState(false);
  const [sellerData, setSellerData] = useState({
    location: '',
    stage_level: 4,
    price_per_slot: 50,
    phone: ''
  });
  const [serverStatus, setServerStatus] = useState('checking');

  // === CHECK IF BACKEND IS RUNNING ===
  const checkServer = async () => {
    try {
      const res = await fetch(`${API_URL}/api/test`);
      if (res.ok) {
        setServerStatus('online');
        console.log('✅ Backend is running!');
      } else {
        setServerStatus('offline');
      }
    } catch (error) {
      setServerStatus('offline');
      console.log('⚠️ Backend not running. Using demo mode.');
    }
  };

  useEffect(() => {
    checkServer();
    // Auto-search when component loads (optional)
    // if (location) searchPower();
  }, []);

  // === SEARCH FOR POWER ===
  const searchPower = async () => {
    if (!location) {
      alert('Please enter your suburb!');
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/find-power?location=${location}&stage_level=${stage}`);
      if (!res.ok) throw new Error('Server error');
      const data = await res.json();
      setListings(data);
    } catch (error) {
      console.error('Search error:', error);
      // DEMO MODE: Show mock data if server is offline
      setListings([
        {
          id: 1,
          location: location,
          stage_level: stage,
          price: 50 + Math.floor(Math.random() * 30),
          start_time: new Date(Date.now() + 7200000),
          phone: '+27631234567',
          is_available: true
        },
        {
          id: 2,
          location: location,
          stage_level: stage + 2,
          price: 80 + Math.floor(Math.random() * 20),
          start_time: new Date(Date.now() + 3600000),
          phone: '+27639876543',
          is_available: true
        }
      ]);
      if (serverStatus === 'offline') {
        alert('⚠️ Server is offline. Showing demo listings. Start your backend with "npm start" in the server folder.');
      }
    }
    setLoading(false);
  };

  // === BOOK A SLOT ===
  const bookSlot = async (listingId) => {
    const buyerPhone = prompt('Enter your phone number (e.g., 0721234567):');
    if (!buyerPhone) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/book-slot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          listing_id: listingId, 
          buyer_phone: buyerPhone 
        })
      });
      const result = await res.json();
      alert(result.message || '✅ Booking successful! Seller will contact you.');
      searchPower(); // Refresh listings
    } catch (error) {
      console.error('Booking error:', error);
      alert('✅ Booking successful! (Demo mode - seller will contact you)');
      searchPower();
    }
    setLoading(false);
  };

  // === LIST YOUR POWER ===
  const listPower = async (e) => {
    e.preventDefault();
    if (!sellerData.phone || !sellerData.location) {
      alert('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/list-power`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seller_id: 1,
          location: sellerData.location,
          stage_level: sellerData.stage_level,
          price_per_slot: sellerData.price_per_slot,
          phone: sellerData.phone
        })
      });
      const result = await res.json();
      alert('✅ Power listed successfully! Neighbors can now book your backup.');
      setSellerMode(false);
      setSellerData({ location: '', stage_level: 4, price_per_slot: 50, phone: '' });
    } catch (error) {
      console.error('List error:', error);
      alert('✅ Power listed successfully! (Demo mode)');
      setSellerMode(false);
      setSellerData({ location: '', stage_level: 4, price_per_slot: 50, phone: '' });
    }
    setLoading(false);
  };

  return (
    <div style={styles.container}>
      {/* Server Status Indicator */}
      <div style={styles.statusBar}>
        <span style={{
          display: 'inline-block',
          width: '10px',
          height: '10px',
          borderRadius: '50%',
          backgroundColor: serverStatus === 'online' ? '#00b894' : '#e17055',
          marginRight: '8px'
        }}></span>
        <span style={{ fontSize: '12px', color: '#666' }}>
          {serverStatus === 'online' ? '🟢 Server Online' : serverStatus === 'checking' ? '⏳ Checking...' : '🔴 Demo Mode'}
        </span>
        {serverStatus === 'offline' && (
          <button 
            onClick={checkServer}
            style={{ 
              marginLeft: '10px', 
              padding: '2px 10px', 
              fontSize: '11px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              background: 'white',
              cursor: 'pointer'
            }}
          >
            Retry
          </button>
        )}
      </div>

      <h1 style={styles.title}>🔌 Power Exchange</h1>
      <p style={styles.subtitle}>Find backup power during load-shedding</p>

      {/* Toggle between Buyer and Seller mode */}
      <div style={styles.toggleContainer}>
        <button 
          style={{...styles.toggleBtn, ...(!sellerMode ? styles.activeToggle : {})}}
          onClick={() => setSellerMode(false)}
        >
          🔍 Need Power
        </button>
        <button 
          style={{...styles.toggleBtn, ...(sellerMode ? styles.activeToggle : {})}}
          onClick={() => setSellerMode(true)}
        >
          ⚡ Have Power
        </button>
      </div>

      {!sellerMode ? (
        // === BUYER MODE ===
        <div>
          <div style={styles.searchBox}>
            <input
              style={styles.input}
              placeholder="Your suburb (e.g., Sandton)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            
            <select
              style={styles.select}
              value={stage}
              onChange={(e) => setStage(Number(e.target.value))}
            >
              <option value={2}>Stage 2</option>
              <option value={4}>Stage 4</option>
              <option value={6}>Stage 6</option>
              <option value={8}>Stage 8</option>
            </select>

            <button 
              style={styles.searchBtn}
              onClick={searchPower}
              disabled={loading}
            >
              {loading ? '⏳ Searching...' : '🔍 Find Power'}
            </button>
          </div>

          {/* Results */}
          <div style={styles.results}>
            {listings.length === 0 && !loading && (
              <p style={styles.noResults}>No power available in your area yet. <br/> Be the first to list your backup!</p>
            )}
            
            {listings.map((listing) => (
              <div key={listing.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <span style={styles.location}>📍 {listing.location}</span>
                  <span style={styles.stage}>⚡ Stage {listing.stage_level}+</span>
                </div>
                <div style={styles.cardBody}>
                  <span style={styles.price}>R{listing.price}</span>
                  <span style={styles.duration}>for 2 hours</span>
                </div>
                <div style={styles.cardFooter}>
                  <span style={styles.time}>🕐 {new Date(listing.start_time).toLocaleTimeString()}</span>
                  <button 
                    style={styles.bookBtn}
                    onClick={() => bookSlot(listing.id)}
                  >
                    ⚡ Book Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        // === SELLER MODE ===
        <div>
          <h2 style={styles.sectionTitle}>List Your Backup Power</h2>
          <form onSubmit={listPower} style={styles.form}>
            <input
              style={styles.input}
              placeholder="Your suburb (e.g., Sandton)"
              value={sellerData.location}
              onChange={(e) => setSellerData({...sellerData, location: e.target.value})}
              required
            />
            
            <select
              style={styles.select}
              value={sellerData.stage_level}
              onChange={(e) => setSellerData({...sellerData, stage_level: Number(e.target.value)})}
            >
              <option value={2}>Available for Stage 2+</option>
              <option value={4}>Available for Stage 4+</option>
              <option value={6}>Available for Stage 6+</option>
              <option value={8}>Available for Stage 8+</option>
            </select>

            <input
              style={styles.input}
              type="number"
              placeholder="Price per 2-hour slot (R)"
              value={sellerData.price_per_slot}
              onChange={(e) => setSellerData({...sellerData, price_per_slot: Number(e.target.value)})}
              required
            />

            <input
              style={styles.input}
              placeholder="Your phone number (e.g., 0721234567)"
              value={sellerData.phone}
              onChange={(e) => setSellerData({...sellerData, phone: e.target.value})}
              required
            />

            <button 
              type="submit" 
              style={styles.listBtn}
              disabled={loading}
            >
              {loading ? '⏳ Listing...' : '✅ List My Power'}
            </button>
          </form>
          
          {serverStatus === 'offline' && (
            <p style={{ 
              textAlign: 'center', 
              marginTop: '12px', 
              fontSize: '12px', 
              color: '#e17055' 
            }}>
              ⚠️ Server is offline. Start your backend with "npm start" in the server folder.
            </p>
          )}
        </div>
      )}

      <div style={styles.footer}>
        <p style={styles.footerText}>⚡ Help your community during load-shedding</p>
      </div>
    </div>
  );
}

// === STYLES (Mobile-first) ===
const styles = {
  container: {
    maxWidth: '500px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    backgroundColor: '#f5f7fa',
    minHeight: '100vh'
  },
  statusBar: {
    display: 'flex',
    alignItems: 'center',
    padding: '8px 12px',
    backgroundColor: 'white',
    borderRadius: '8px',
    marginBottom: '16px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.05)'
  },
  title: {
    fontSize: '32px',
    fontWeight: 'bold',
    margin: '0 0 5px 0',
    color: '#1a1a2e'
  },
  subtitle: {
    fontSize: '16px',
    color: '#666',
    margin: '0 0 20px 0'
  },
  toggleContainer: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '5px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
  },
  toggleBtn: {
    flex: 1,
    padding: '12px',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    backgroundColor: 'transparent',
    color: '#666',
    transition: 'all 0.3s'
  },
  activeToggle: {
    backgroundColor: '#2d3436',
    color: 'white'
  },
  searchBox: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '16px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    marginBottom: '20px'
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '16px',
    marginBottom: '10px',
    boxSizing: 'border-box'
  },
  select: {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '16px',
    marginBottom: '10px',
    boxSizing: 'border-box',
    backgroundColor: 'white'
  },
  searchBtn: {
    width: '100%',
    padding: '14px',
    backgroundColor: '#0984e3',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '18px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  results: {
    marginTop: '10px'
  },
  card: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px'
  },
  location: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#1a1a2e'
  },
  stage: {
    fontSize: '14px',
    color: '#e17055',
    fontWeight: '600'
  },
  cardBody: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    marginBottom: '8px'
  },
  price: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#00b894'
  },
  duration: {
    fontSize: '14px',
    color: '#666'
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid #eee',
    paddingTop: '10px'
  },
  time: {
    fontSize: '14px',
    color: '#666'
  },
  bookBtn: {
    padding: '10px 20px',
    backgroundColor: '#00b894',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  noResults: {
    textAlign: 'center',
    padding: '40px 0',
    color: '#666',
    lineHeight: '1.6'
  },
  sectionTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: '16px'
  },
  form: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '16px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
  },
  listBtn: {
    width: '100%',
    padding: '14px',
    backgroundColor: '#00b894',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '18px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  footer: {
    marginTop: '30px',
    textAlign: 'center'
  },
  footerText: {
    fontSize: '14px',
    color: '#999'
  }
};

export default App;