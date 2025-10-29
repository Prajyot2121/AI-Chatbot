 // Constants
    const STORAGE_KEY = 'chatConversation';
    const URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=AIzaSyD86lQtiS07oGgYVTEtOPNKVwXUwnaLo7o";

    // Elements
    const chatResults = document.getElementById('chat-results');
    const chatInput = document.getElementById('chat-input');
    const chatForm = document.getElementById('chat-form');
    const loadingOverlay = document.getElementById('loading-overlay');
    const newChatBtn = document.getElementById('new-chat-btn');
    const recentChatsContainer = document.getElementById('recent-chats');
    const sidebar = document.getElementById('sidebar');
    const menuBtn = document.getElementById('menu-btn');

    // State
    let chatHistory = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // Utility Functions

    // Check if string is a heading - matches **something* pattern
    function checkHeading(str) {
      return /^\*\*.*\*$/.test(str);
    }
    // Remove ** and trailing * from string
    function replaceHeading(str) {
      return str.replace(/^\*\*|(\*)$/g, "");
    }

    // Render chat history to screen
    function renderChat() {
      chatResults.innerHTML = '';

      for (let i = 0; i < chatHistory.length; i++) {
        const item = chatHistory[i];
        if (item.type === 'q') {
          const qElem = document.createElement('div');
          qElem.className = 'questions';
          qElem.textContent = item.text;
          chatResults.appendChild(qElem);
        } else if (item.type === 'a') {
          // item.text is array of answer parts
          item.text.forEach((ansText, idx) => {
            const aElem = document.createElement('div');
            aElem.className = 'answers';

            // Apply styles similar to React version:
            // First answer: firsttext, headings: subheading, else normaltext
            if (idx === 0) {
              aElem.innerHTML = `<span class="firsttext">${ansText}</span>`;
            } else if (checkHeading(ansText)) {
              aElem.innerHTML = `<span class="subheading">${replaceHeading(ansText)}</span>`;
            } else {
              aElem.innerHTML = `<span class="normaltext">${ansText}</span>`;
            }
            chatResults.appendChild(aElem);
          });
        }
      }

      // Scroll to bottom
      chatResults.scrollTop = chatResults.scrollHeight;
    }

    // Save chat history to localStorage
    function saveChatHistory() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chatHistory));
    }

    // Clear chat history (for new chat)
    function clearChat() {
      chatHistory = [];
      saveChatHistory();
      renderChat();
    }

    // Add recent chats — for demo, just shows last questions
    function renderRecentChats() {
      // Clear previous
      recentChatsContainer.innerHTML = '<p>Recent</p>';
      const lastQuestions = chatHistory.filter(item => item.type === 'q').slice(-5).reverse();

      if (lastQuestions.length === 0) {
        const p = document.createElement('p');
        p.style.fontStyle = 'italic';
        p.style.fontSize = '0.9rem';
        p.textContent = 'No recent chats';
        recentChatsContainer.appendChild(p);
        return;
      }

      lastQuestions.forEach(q => {
        const div = document.createElement('div');
        div.className = 'recent-entry option';
        div.textContent = q.text.length > 20 ? q.text.slice(0, 20) + '...' : q.text;
        div.title = q.text;
        div.addEventListener('click', () => {
          // Scroll to the question in the chat area when clicked
          // Find the index of question in chatHistory
          let idx = chatHistory.findIndex(item => item.type === 'q' && item.text === q.text);
          if (idx !== -1) {
            // Scroll to approx position
            const children = chatResults.children;
            if (children[idx]) {
              children[idx].scrollIntoView({ behavior: 'smooth' });
            }
          }
        });
        recentChatsContainer.appendChild(div);
      });
    }

    // Ask question handler - async fetch
    async function askQuestion(questionText) {
      if (!questionText.trim()) {
        alert("Please enter a question.");
        return;
      }

      loadingOverlay.style.display = 'flex';

      const payload = {
        contents: [
          {
            parts: [{ text: questionText }]
          }
        ]
      };

      try {
        const response = await fetch(URL, {
          method: "POST",
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status} ${response.statusText}`);
        }

        const json = await response.json();
        let answer = json.candidates?.[0]?.content?.parts?.[0]?.text || '';

        // Split answers by "* " pattern like in your code
        const parts = answer.split("* ").map(s => s.trim()).filter(Boolean);

        // Add Q and A to chatHistory
        chatHistory.push({ type: 'q', text: questionText });
        chatHistory.push({ type: 'a', text: parts });

        saveChatHistory();
        renderChat();
        renderRecentChats();

        chatInput.value = '';
        chatInput.focus();

      } catch (err) {
        alert("Error getting answer: " + err.message);
      } finally {
        loadingOverlay.style.display = 'none';
      }
    }

    // Event Listeners
    chatForm.addEventListener('submit', e => {
      e.preventDefault();
      askQuestion(chatInput.value);
    });

    // New chat button clears the chat
    newChatBtn.addEventListener('click', () => {
      if (confirm("Start a new chat? This will clear current chat history.")) {
        clearChat();
        renderRecentChats();
      }
    });

    // Menu toggle for sidebar (optional)
    let sidebarExtended = true;
    menuBtn.addEventListener('click', () => {
      sidebarExtended = !sidebarExtended;
      if (sidebarExtended) {
        sidebar.style.width = '15vw';
        newChatBtn.style.display = 'flex';
        recentChatsContainer.style.display = 'block';
        Array.from(sidebar.querySelectorAll('.option span.option-text')).forEach(el => el.style.display = 'inline');
      } else {
        sidebar.style.width = '50px';
        newChatBtn.style.display = 'none';
        recentChatsContainer.style.display = 'none';
        Array.from(sidebar.querySelectorAll('.option span.option-text')).forEach(el => el.style.display = 'none');
      }
    });

    // Initialize
    renderChat();
    renderRecentChats();