
// ========================================
// XS & OS MESSAGING SYSTEM
// ========================================

// STORAGE

const STORAGE_KEY = "xsos_messaging_v1";

// SAMPLE MATCHES

const defaultChats = [
    {
        id: 1,
        name: "Sophie",
        online: true,
        unread: 2,
        messages: [
            {
                text: "Hey! How are you? 💕",
                sender: "received",
                time: Date.now() - 3600000
            },
            {
                text: "I'm good, how are you?",
                sender: "sent",
                time: Date.now() - 3500000
            },
            {
                text: "Would you like to play a game? 😊",
                sender: "received",
                time: Date.now() - 3000000
            }
        ]
    },

    {
        id: 2,
        name: "Jack",
        online: true,
        unread: 0,
        messages: [
            {
                text: "Hey! Nice to match with you!",
                sender: "received",
                time: Date.now() - 7200000
            },
            {
                text: "You too! 😊",
                sender: "sent",
                time: Date.now() - 7100000
            }
        ]
    },

    {
        id: 3,
        name: "Emily",
        online: false,
        unread: 1,
        messages: [
            {
                text: "What music do you listen to?",
                sender: "received",
                time: Date.now() - 86400000
            }
        ]
    },

    {
        id: 4,
        name: "Daniel",
        online: true,
        unread: 0,
        messages: [
            {
                text: "We should get to know each other!",
                sender: "received",
                time: Date.now() - 172800000
            }
        ]
    }
];


// ========================================
// LOAD SAVED CONVERSATIONS
// ========================================

let chats;

try {

    const savedChats = localStorage.getItem(STORAGE_KEY);

    chats = savedChats
        ? JSON.parse(savedChats)
        : defaultChats;

    if (!Array.isArray(chats)) {
        chats = defaultChats;
    }

} catch (error) {

    chats = defaultChats;

}

let activeChatId = null;

let currentFilter = "all";


// ========================================
// PAGE ELEMENTS
// ========================================

const chatList = document.getElementById("chatList");

const messages = document.getElementById("messages");

const searchInput = document.getElementById("searchInput");

const messageInput = document.getElementById("messageInput");

const sendButton = document.getElementById("sendButton");

const activeChat = document.getElementById("activeChat");

const emptyChat = document.getElementById("emptyChat");

const headerName = document.getElementById("headerName");

const headerAvatar = document.getElementById("headerAvatar");

const headerStatus = document.getElementById("headerStatus");

const messagingContainer = document.querySelector(
    ".messaging-container"
);


// ========================================
// SAVE CONVERSATIONS
// ========================================

function saveChats() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(chats)
        );

    } catch (error) {

        alert("Unable to save messages in this browser.");

    }

}


// ========================================
// FORMAT TIME
// ========================================

function formatTime(timestamp) {

    return new Date(timestamp).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });

}


// ========================================
// GET LAST MESSAGE
// ========================================

function getLastMessage(chat) {

    if (!chat.messages.length) {

        return "Start a conversation 💕";

    }

    return chat.messages[chat.messages.length - 1].text;

}


// ========================================
// DISPLAY CHAT LIST
// ========================================

function renderChatList() {

    chatList.innerHTML = "";

    const searchTerm = searchInput.value.toLowerCase();

    let filteredChats = chats.filter(chat => {

        return chat.name.toLowerCase().includes(searchTerm);

    });


    // UNREAD FILTER

    if (currentFilter === "unread") {

        filteredChats = filteredChats.filter(chat => {

            return chat.unread > 0;

        });

    }


    // SORT BY MOST RECENT MESSAGE

    filteredChats.sort((a, b) => {

        const timeA = a.messages.length
            ? a.messages[a.messages.length - 1].time
            : 0;

        const timeB = b.messages.length
            ? b.messages[b.messages.length - 1].time
            : 0;

        return timeB - timeA;

    });


    // EMPTY SEARCH RESULTS

    if (filteredChats.length === 0) {

        chatList.innerHTML = `
            <p style="
                padding:20px;
                color:#999;
                text-align:center;
            ">
                No conversations found 💌
            </p>
        `;

        return;

    }


    // CREATE CHAT ITEMS

    filteredChats.forEach(chat => {

        const lastMessage = getLastMessage(chat);

        const lastTime = chat.messages.length
            ? formatTime(
                chat.messages[chat.messages.length - 1].time
            )
            : "";


        const item = document.createElement("div");

        item.className = "chat-item";


        if (chat.id === activeChatId) {

            item.classList.add("selected");

        }


        // BUILD CHAT ITEM

        const avatar = document.createElement("div");

        avatar.className = "avatar";

        avatar.textContent = chat.name.charAt(0).toUpperCase();


        const details = document.createElement("div");

        details.className = "chat-details";


        const name = document.createElement("h4");

        name.textContent = chat.name;


        const preview = document.createElement("p");

        preview.textContent = lastMessage;


        details.appendChild(name);

        details.appendChild(preview);


        const meta = document.createElement("div");

        meta.className = "chat-meta";


        const time = document.createElement("span");

        time.className = "chat-time";

        time.textContent = lastTime;

        meta.appendChild(time);


        if (chat.unread > 0) {

            const unread = document.createElement("span");

            unread.className = "unread";

            unread.textContent = chat.unread;

            meta.appendChild(unread);

        }


        item.appendChild(avatar);

        item.appendChild(details);

        item.appendChild(meta);


        item.addEventListener("click", () => {

            openChat(chat.id);

        });


        chatList.appendChild(item);

    });

}


// ========================================
// OPEN CONVERSATION
// ========================================

function openChat(id) {

    const chat = chats.find(c => c.id === id);

    if (!chat) return;


    activeChatId = id;

    chat.unread = 0;

    saveChats();


    // SHOW CHAT WINDOW

    emptyChat.classList.add("hidden");

    activeChat.classList.remove("hidden");

    messagingContainer.classList.add("chat-open");


    // UPDATE CHAT HEADER

    headerName.textContent = chat.name;

    headerAvatar.textContent =
        chat.name.charAt(0).toUpperCase();

    headerStatus.textContent = chat.online
        ? "● Online"
        : "Offline";


    renderMessages();

    renderChatList();

}


// ========================================
// DISPLAY MESSAGES
// ========================================

function renderMessages() {

    const chat = chats.find(c => c.id === activeChatId);

    if (!chat) return;


    messages.innerHTML = "";


    // DATE LABEL

    const dateLabel = document.createElement("div");

    dateLabel.className = "date-label";

    dateLabel.textContent =
        "Your conversation with " + chat.name;

    messages.appendChild(dateLabel);


    // DISPLAY EACH MESSAGE

    chat.messages.forEach(message => {

        const messageElement = document.createElement("div");

        messageElement.className =
            "message " + message.sender;


        const bubble = document.createElement("div");

        bubble.className = "message-bubble";

        bubble.textContent = message.text;


        const time = document.createElement("span");

        time.className = "message-time";

        time.textContent = formatTime(message.time);


        messageElement.appendChild(bubble);

        messageElement.appendChild(time);

        messages.appendChild(messageElement);

    });


    // SCROLL TO LATEST MESSAGE

    messages.scrollTop = messages.scrollHeight;

}


// ========================================
// SEND MESSAGE
// ========================================

function sendMessage() {

    const text = messageInput.value.trim();


    // CHECK MESSAGE IS NOT EMPTY

    if (!text) return;

    if (!activeChatId) return;


    const chat = chats.find(c => c.id === activeChatId);

    if (!chat) return;


    // CREATE MESSAGE

    const newMessage = {

        text: text,

        sender: "sent",

        time: Date.now()

    };


    // ADD MESSAGE TO CONVERSATION

    chat.messages.push(newMessage);


    // CLEAR INPUT

    messageInput.value = "";


    // SAVE AND UPDATE

    saveChats();

    renderMessages();

    renderChatList();

}


// ========================================
// SEND BUTTON
// ========================================

sendButton.addEventListener("click", sendMessage);


// ========================================
// SEND MESSAGE USING ENTER
// ========================================

messageInput.addEventListener("keydown", function(event) {

    if (
        event.key === "Enter" &&
        !event.shiftKey
    ) {

        event.preventDefault();

        sendMessage();

    }

});


// ========================================
// SEARCH CONVERSATIONS
// ========================================

searchInput.addEventListener("input", function() {

    renderChatList();

});


// ========================================
// FILTER CONVERSATIONS
// ========================================

document.querySelectorAll(".filter").forEach(button => {

    button.addEventListener("click", function() {


        // REMOVE PREVIOUS ACTIVE CLASS

        document.querySelectorAll(".filter").forEach(btn => {

            btn.classList.remove("active");

        });


        // ADD ACTIVE CLASS

        button.classList.add("active");


        // CHANGE FILTER

        currentFilter = button.dataset.filter;


        renderChatList();

    });

});


// ========================================
// DELETE CONVERSATION
// ========================================

document.getElementById("deleteChat").addEventListener(
    "click",
    function() {

        if (!activeChatId) return;


        const chat = chats.find(c => c.id === activeChatId);

        if (!chat) return;


        const confirmed = confirm(
            "Are you sure you want to delete your conversation with " +
            chat.name + "?"
        );


        if (!confirmed) return;


        // REMOVE CONVERSATION

        chats = chats.filter(c => c.id !== activeChatId);


        activeChatId = null;


        // SAVE CHANGES

        saveChats();


        // RETURN TO EMPTY SCREEN

        activeChat.classList.add("hidden");

        emptyChat.classList.remove("hidden");

        messagingContainer.classList.remove("chat-open");


        renderChatList();

    }
);


// ========================================
// EMOJI PICKER
// ========================================

const emojiButton = document.getElementById("emojiButton");

const emojiPicker = document.getElementById("emojiPicker");


emojiButton.addEventListener("click", function() {

    emojiPicker.classList.toggle("hidden");

});


// ADD SELECTED EMOJI

emojiPicker.querySelectorAll("button").forEach(button => {

    button.addEventListener("click", function() {

        messageInput.value += button.textContent;

        messageInput.focus();

        emojiPicker.classList.add("hidden");

    });

});


// CLOSE EMOJI PICKER WHEN CLICKING ELSEWHERE

document.addEventListener("click", function(event) {

    if (
        !emojiPicker.contains(event.target) &&
        event.target !== emojiButton
    ) {

        emojiPicker.classList.add("hidden");

    }

});


// ========================================
// START MESSAGING SYSTEM
// ========================================

renderChatList();

console.log("XS & OS Messaging System Loaded Successfully!");

