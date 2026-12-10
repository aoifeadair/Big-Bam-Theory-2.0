
// Import the tools needed for unit testing
const test = require("node:test");
const assert = require("node:assert/strict");

// Create a basic browser environment for app.js
global.window = {};
global.document = {
    addEventListener: () => {}
};

// Load our actual website code
require("../src/app.js");

// Get the email validation function from app.js
const studentEmail = window.XOS.studentEmail;

// Test a correct ATU email
test("Valid ATU email", () => {
    assert.equal(studentEmail("g12345678@atu.ie"), true);
});

// Test a Gmail address
test("Invalid Gmail address", () => {
    assert.equal(studentEmail("example@gmail.com"), false);
});

// Test an incorrect student number
test("Incorrect student number", () => {
    assert.equal(studentEmail("g123@atu.ie"), false);
});

// Test an empty email
test("Empty email", () => {
    assert.equal(studentEmail(""), false);
});

// Test an email containing capital letters
test("Capital letters in email", () => {
    assert.equal(studentEmail("G12345678@ATU.IE"), true);
});

// Test a student number that is too long
test("Student number too long", () => {
    assert.equal(studentEmail("g123456789@atu.ie"), false);
});
