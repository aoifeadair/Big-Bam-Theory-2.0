
document.getElementById("contactForm").addEventListener("submit", function(event) {

    event.preventDefault();

    let recipient = document.getElementById("recipient").value;
    let name = document.getElementById("name").value;
    let email = document.getElementById("email").value;
    let subject = document.getElementById("subject").value;
    let message = document.getElementById("message").value;

    let body = "Name: " + name +
               "\nEmail: " + email +
               "\n\nMessage:\n" + message;

    window.location.href =
        "mailto:" + recipient +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

});
