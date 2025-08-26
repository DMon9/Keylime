// Enhanced SPA with smooth transitions
const tabs = document.querySelectorAll(".tabs a");
const panels = document.querySelectorAll(".panel");

tabs.forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  
  // Remove active states
  tabs.forEach(t => t.classList.remove("active"));
  panels.forEach(p => p.classList.remove("show"));
  
  // Add active state to clicked tab
  a.classList.add("active");
  
  // Show corresponding panel with animation
  const id = a.getAttribute("href").replace("#", "");
  const targetPanel = document.getElementById(id);
  if (targetPanel) {
    targetPanel.classList.add("show");
  }
}));

// Enhanced ticker and odds loading
let oddsUpdateInterval;
let tickerUpdateInterval;

async function loadTicker() {
  try {
    // Mock sports data - in production, this would come from your API
    const sportsData = [
      { sport: 'NFL', home: 'Chiefs', away: 'Bills', homeScore: 31, awayScore: 24, status: 'final' },
      { sport: 'NFL', home: 'Cowboys', away: 'Eagles', homeScore: 21, awayScore: 26, status: 'final' },
      { sport: 'NFL', home: 'Packers', away: 'Bears', homeScore: 0, awayScore: 0, status: 'live', time: '2nd Q 8:42' },
      { sport: 'NBA', home: 'Lakers', away: 'Celtics', homeScore: 112, awayScore: 108, status: 'final' },
      { sport: 'NBA', home: 'Warriors', away: 'Heat', homeScore: 0, awayScore: 0, status: 'upcoming', time: '8:00 PM ET' },
      { sport: 'MLB', home: 'Yankees', away: 'Red Sox', homeScore: 8, awayScore: 5, status: 'final' },
      { sport: 'MLB', home: 'Dodgers', away: 'Giants', homeScore: 0, awayScore: 0, status: 'upcoming', time: '10:15 PM ET' }
    ];

    const ticker = document.getElementById("ticker");
    const tickerHTML = sportsData.map(game => {
      let statusClass = 'ticker-final';
      let statusText = 'FINAL';
      let scoreDisplay = '';

      if (game.status === 'live') {
        statusClass = 'ticker-live';
        statusText = `🔴 ${game.time || 'LIVE'}`;
        scoreDisplay = `<span class="ticker-score">${game.homeScore}-${game.awayScore}</span>`;
      } else if (game.status === 'final') {
        statusClass = 'ticker-final';
        statusText = 'FINAL';
        scoreDisplay = `<span class="ticker-score">${game.homeScore}-${game.awayScore}</span>`;
      } else {
        statusClass = 'ticker-upcoming';
        statusText = game.time || 'UPCOMING';
        scoreDisplay = '';
      }

      return `
        <div class="ticker-item">
          <span class="${statusClass}">${statusText}</span>
          <span>${game.sport}: ${game.away} @ ${game.home}</span>
          ${scoreDisplay}
        </div>
      `;
    }).join('');

    ticker.innerHTML = tickerHTML;
  } catch (e) {
    console.error('Error loading ticker:', e);
    document.getElementById("ticker").innerHTML = '<div class="ticker-item">Sports data unavailable</div>';
  }
}

async function loadOdds() {
  const oddsList = document.getElementById("odds-list");
  
  try {
    const res = await fetch("/.netlify/functions/odds-live");
    const data = await res.json();

    if (data && data.length > 0) {
      // Enhanced cards with better styling
      const html = data.map(g => {
        const time = new Date(g.commence_time);
        const isLive = time <= new Date();
        const timeStr = isLive ? "Live Now" : time.toLocaleString();
        const statusClass = isLive ? "status-live" : (time > new Date() ? "status-upcoming" : "status-ended");
        
        const bm = g.bookmakers?.[0];
        const market = bm?.markets?.[0];
        const outcomes = market?.outcomes || [];
        
        return `
          <div class="game card">
            <h3>${g.home_team} vs ${g.away_team}</h3>
            <div class="${statusClass}" style="margin-bottom: 12px;">${timeStr}</div>
            <div style="font-size: 14px; color: var(--muted); margin-bottom: 8px;">${g.sport_title}</div>
            ${outcomes.length > 0 ? `
              <div style="background: var(--bg); padding: 12px; border-radius: 8px; border: 1px solid var(--border);">
                ${outcomes.map(o => `
                  <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                    <span>${o.name}</span>
                    <span style="font-weight: 600; color: var(--accent);">${o.price > 0 ? '+' : ''}${o.price}</span>
                  </div>
                `).join('')}
              </div>
            ` : '<div style="color: var(--muted); font-style: italic;">No odds available</div>'}
          </div>
        `;
      }).join("");
      
      oddsList.innerHTML = html;
    } else {
      oddsList.innerHTML = '<div class="card" style="text-align: center; color: var(--muted);">No odds data available</div>';
    }
  } catch (e) {
    console.error('Error loading odds:', e);
    oddsList.innerHTML = '<div class="card" style="text-align: center; color: var(--danger);">Failed to load odds data</div>';
  }
}

async function loadContests() {
  try {
    // Mock contest data - in production, this would come from Supabase
    const contests = [
      {
        id: 1,
        type: '1v1',
        title: 'Packers vs Bears - Pick the Winner',
        fee: 25,
        prize: 45,
        entries: '1/2',
        league: 'NFL'
      },
      {
        id: 2,
        type: '2v2',
        title: 'Patriots vs Jets - Over/Under 38.5',
        fee: 50,
        prize: 180,
        entries: '3/4',
        league: 'NFL'
      },
      {
        id: 3,
        type: 'Group',
        title: 'Warriors vs Heat - Spread Pick',
        fee: 100,
        prize: 1800,
        entries: '15/20',
        league: 'NBA'
      },
      {
        id: 4,
        type: 'Tournament',
        title: 'Dodgers vs Giants - Total Runs',
        fee: 15,
        prize: 800,
        entries: '42/64',
        league: 'MLB'
      }
    ];

    const contestsList = document.getElementById("contests-list");
    const html = contests.map(contest => `
      <div class="contest-card">
        <div class="contest-type">${contest.type}</div>
        <h3>${contest.title}</h3>
        <div class="contest-prize">$${contest.prize}</div>
        <div class="contest-entries">${contest.entries} entries • ${contest.league}</div>
        <button class="enter-btn" onclick="joinContest(${contest.id}, ${contest.fee})">
          Join for $${contest.fee}
        </button>
      </div>
    `).join('');

    contestsList.innerHTML = html;
  } catch (e) {
    console.error('Error loading contests:', e);
  }
}

async function loadPicks() {
  try {
    // Mock picks data - in production, this would come from Supabase
    const picks = [
      {
        id: 1,
        user: 'Player123',
        game: 'Packers @ Bears',
        type: 'Over 42.5',
        stake: 50,
        odds: 1.9,
        details: 'Total points over 42.5'
      },
      {
        id: 2,
        user: 'SportsFan',
        game: 'Lakers @ Celtics',
        type: 'Lakers -1.5',
        stake: 100,
        odds: 1.85,
        details: 'Lakers to cover the spread'
      },
      {
        id: 3,
        user: 'BetMaster',
        game: 'Yankees @ Red Sox',
        type: 'Under 9.5',
        stake: 75,
        odds: 2.1,
        details: 'Total runs under 9.5'
      }
    ];

    const picksList = document.getElementById("picks-list");
    const html = picks.map(pick => `
      <div class="pick-card">
        <div class="pick-header">
          <div class="pick-type">${pick.type}</div>
          <div class="pick-stake">$${pick.stake}</div>
        </div>
        <div style="font-weight: 600; margin-bottom: 4px;">${pick.game}</div>
        <div class="pick-details">${pick.details} • Odds: ${pick.odds} • by ${pick.user}</div>
        <button class="bet-button" onclick="betAgainstPick(${pick.id})">
          Bet Against (Win $${Math.round(pick.stake * pick.odds)})
        </button>
      </div>
    `).join('');

    picksList.innerHTML = html;
  } catch (e) {
    console.error('Error loading picks:', e);
  }
}

function joinContest(contestId, fee) {
  alert(`Joining contest ${contestId} for $${fee}. Payment integration would process this.`);
}

function betAgainstPick(pickId) {
  alert(`Betting against pick ${pickId}. This would open a payment modal.`);
}

function createPick() {
  const game = document.getElementById('pick-game').value;
  const type = document.getElementById('pick-type').value;
  const value = document.getElementById('pick-value').value;
  const stake = document.getElementById('pick-stake').value;

  if (!game || !type || !value || !stake) {
    alert('Please fill in all fields');
    return;
  }

  alert(`Creating pick: ${type} ${value} on ${game} for $${stake}`);
  // In production, this would save to Supabase and refresh the picks list
  loadPicks();
}

// Load odds immediately and set up auto-refresh
loadTicker();
loadOdds();
loadContests();
loadPicks();

tickerUpdateInterval = setInterval(loadTicker, 30000); // Update ticker every 30 seconds
oddsUpdateInterval = setInterval(loadOdds, 60000); // Update every minute

// Enhanced fee calculator with better formatting
const amountInput = document.querySelector('#create-form [name="amount"]');
const feeEl = document.getElementById("fee");
const totalEl = document.getElementById("total");
const wEntry = document.getElementById("w-entry");
const wFee = document.getElementById("w-fee");
const wTotal = document.getElementById("w-total");

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(amount);
}

function refreshFee() {
  const amt = parseFloat(amountInput?.value || "0");
  const fee = amt * 0.10;
  const total = amt + fee;
  
  if (feeEl) feeEl.textContent = formatCurrency(fee);
  if (totalEl) totalEl.textContent = formatCurrency(total);
  if (wEntry) wEntry.textContent = formatCurrency(amt);
  if (wFee) wFee.textContent = formatCurrency(fee);
  if (wTotal) wTotal.textContent = formatCurrency(total);
}

if (amountInput) {
  ["input", "change"].forEach(ev => amountInput.addEventListener(ev, refreshFee));
}
refreshFee();

// Enhanced form validation and submission
function validateCardNumber(number) {
  const cleaned = number.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
  return cleaned.length >= 13 && cleaned.length <= 19;
}

function validateExpiry(month, year) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  
  const expMonth = parseInt(month);
  const expYear = parseInt(year);
  
  if (expMonth < 1 || expMonth > 12) return false;
  if (expYear < currentYear) return false;
  if (expYear === currentYear && expMonth < currentMonth) return false;
  
  return true;
}

function validateCVV(cvv) {
  return cvv.length >= 3 && cvv.length <= 4 && /^\d+$/.test(cvv);
}

// Enhanced payment processing with better UX
document.getElementById("create-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const form = e.target;
  const btn = form.querySelector("button[type=submit]");
  const originalText = btn.textContent;
  
  // Get form data
  const title = form.querySelector('[name="title"]').value.trim();
  const amt = parseFloat(amountInput.value || "0");
  const cardNumber = document.getElementById("cc-number").value.trim();
  const expMonth = document.getElementById("cc-exp-mm").value.trim();
  const expYear = document.getElementById("cc-exp-yy").value.trim();
  const cvv = document.getElementById("cc-cvv").value.trim();

  // Enhanced validation
  if (!title) {
    alert("Please enter a contest title");
    return;
  }
  
  if (amt < 1) {
    alert("Entry amount must be at least $1.00");
    return;
  }
  
  if (!validateCardNumber(cardNumber)) {
    alert("Please enter a valid card number");
    return;
  }
  
  if (!validateExpiry(expMonth, expYear)) {
    alert("Please enter a valid expiration date");
    return;
  }
  
  if (!validateCVV(cvv)) {
    alert("Please enter a valid CVV");
    return;
  }

  // Show loading state
  btn.disabled = true;
  btn.innerHTML = '<span class="loading"></span>Processing Payment...';

  try {
    const res = await fetch("/.netlify/functions/paykings-charge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        amount: amt, 
        cardNumber, 
        expMonth, 
        expYear, 
        cvv,
        contestTitle: title
      })
    });
    
    const data = await res.json();
    
    if (data?.success) {
      // Success feedback
      btn.innerHTML = '✅ Payment Successful!';
      btn.style.background = 'var(--success)';
      
      setTimeout(() => {
        alert(`🎉 Contest created successfully!\n\nTitle: ${title}\nEntry: ${formatCurrency(amt)}\nFee: ${formatCurrency(parseFloat(data.fee))}\nTotal Charged: ${formatCurrency(parseFloat(data.totalAmount))}`);
        
        // Reset form
        form.reset();
        refreshFee();
        
        // Switch to contests tab
        document.querySelector('.tabs a[href="#contests"]').click();
      }, 1500);
      
    } else {
      throw new Error(data?.error || "Payment failed");
    }
  } catch (err) {
    console.error('Payment error:', err);
    alert(`❌ Payment failed: ${err.message}\n\nPlease check your card details and try again.`);
  } finally {
    setTimeout(() => {
      btn.disabled = false;
      btn.textContent = originalText;
      btn.style.background = '';
    }, 2000);
  }
});

// Auto-format card number input
document.getElementById("cc-number")?.addEventListener("input", function(e) {
  let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
  let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
  e.target.value = formattedValue;
});

// Auto-format expiry inputs
document.getElementById("cc-exp-mm")?.addEventListener("input", function(e) {
  let value = e.target.value.replace(/[^0-9]/g, '');
  if (value.length >= 2) {
    value = value.substring(0, 2);
  }
  e.target.value = value;
});

document.getElementById("cc-exp-yy")?.addEventListener("input", function(e) {
  let value = e.target.value.replace(/[^0-9]/g, '');
  if (value.length >= 4) {
    value = value.substring(0, 4);
  }
  e.target.value = value;
});

// CVV input formatting
document.getElementById("cc-cvv")?.addEventListener("input", function(e) {
  let value = e.target.value.replace(/[^0-9]/g, '');
  if (value.length >= 4) {
    value = value.substring(0, 4);
  }
  e.target.value = value;
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (oddsUpdateInterval) {
    clearInterval(oddsUpdateInterval);
  }
});

// Add some visual feedback for interactions
document.addEventListener('DOMContentLoaded', () => {
  // Add ripple effect to buttons
  document.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', function(e) {
      const ripple = document.createElement('span');
      const rect = this.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      
      ripple.style.cssText = `
        position: absolute;
        width: ${size}px;
        height: ${size}px;
        left: ${x}px;
        top: ${y}px;
        background: rgba(255, 255, 255, 0.3);
        border-radius: 50%;
        transform: scale(0);
        animation: ripple 0.6s linear;
        pointer-events: none;
      `;
      
      this.style.position = 'relative';
      this.style.overflow = 'hidden';
      this.appendChild(ripple);
      
      setTimeout(() => ripple.remove(), 600);
    });
  });
});

// Add CSS for ripple animation
const style = document.createElement('style');
style.textContent = `
  @keyframes ripple {
    to {
      transform: scale(4);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);