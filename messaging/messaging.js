
// The currently selected conversation
let currentChat = "Jamie";

// Example conversations for the prototype
let defaultChats = {

    Jamie: [
        {
            text: "Hey! Ready for a game of X's & O's? ♡",
            type: "received",
            time: "12:30"
        },
        {
            text: "Only if you're ready to lose!",
            type: "sent",
            time: "12:31"
        },
        {
            text: "Challenge accepted! 😂",
            type: "received",
            time: "12:32"
        }
    ],

    Alex: [
        {
            text: "Hey, how are you?",
            type: "received",
            time: "11:20"
        }
    ],

    Taylor: [
        {
            text: "Fancy a game?",
            type: "received",
            time: "10:15"
        }
    ]

};

// Load saved messages
let conversations = JSON.parse(
    localStorage.getItem("xsosMessages")
) || defaultChats;


// Profile colours
let colours = {
    Jamie: "pink",
    Alex: "blue",
    Taylor: "purple"
};


// Display the selected conversation
function displayMessages() {

    let chatBox = document.getElementById("chatMessages");

    chatBox.innerHTML = "";

    conversations[currentChat].forEach(function(message) {

        let bubble = document.createElement("div");

        bubble.className = "message " + message.type;

        // Display the message safely as text
        bubble.textContent = message.text;

        let time = document.createElement("span");

        time.className = "message-time";
        time.textContent = message.time;

        bubble.appendChild(time);

        chatBox.appendChild(bubble);

    });

    // Scroll to the latest message
    chatBox.scrollTop = chatBox.scrollHeight;

}


// Switch between conversations
function openChat(name, button) {

    currentChat = name;

    document.getElementById("chatName").textContent = name;

    let avatar = document.getElementById("chatAvatar");

    avatar.textContent = name.charAt(0);

    avatar.className = "avatar " + colours[name];

    document.querySelectorAll(".person").forEach(function(person) {

        person.classList.remove("selected");

    });

    button.classList.add("selected");

    document.getElementById("messageInput").value = "";

    displayMessages();

}


// Send a message
document.getElementById("messageForm")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        let input = document.getElementById("messageInput");

        let message = input.value.trim();

        // Prevent empty messages
        if (message === "") {
            return;
        }

        // Get the current time
        let currentTime = new Date().toLocaleTimeString(
            "en-IE",
            {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false
            }
        );

        // Add the message to the selected conversation
        conversations[currentChat].push({

            text: message,
            type: "sent",
            time: currentTime

        });

        // Save messages in the browser
        localStorage.setItem(
            "xsosMessages",
            JSON.stringify(conversations)
        );

        input.value = "";

        displayMessages();

        input.focus();

    });


// Add a heart to the message
function addHeart() {

    let input = document.getElementById("messageInput");

    if (input.value.length < 1000) {
        input.value += "♡";
    }

    input.focus();

}


// Search through matches
document.getElementById("search")
    .addEventListener("input", function() {

        let search = this.value.toLowerCase();

        document.querySelectorAll(".person")
            .forEach(function(person) {

                let name = person.textContent.toLowerCase();

                if (name.includes(search)) {

                    person.style.display = "flex";

                } else {

                    person.style.display = "none";

                }

            });

    });


// Display messages when the page loads
displayMessages();
