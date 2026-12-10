
# Website Architecture

## Overview

Our website X's & O's was created using HTML, CSS, JavaScript and Supabase.

We used these technologies to create a dating website for ATU students where they can have a fun dating website with a game, matching and making their own profile.

## Frontend

The frontend is the part of the website that the user can see and interact with.

We used HTML to create the structure of our pages, CSS to design and style the website to our preferences which we think the users will like and JavaScript to make the different features work.

The main pages of our website are:

Home

Sign Up

Login

Discover

My Profile

My Matches

Messages

Games

About Us

Contact

## Backend

We used Supabase as the backend for our website.

Supabase allows our website to store and retrieve information from our database.

The backend is used for:

Creating user accounts.

Logging users in and out.

Saving student profile information.

Storing profile pictures.

Matching students.

Sending and receiving messages.

Saving and updating Tic-Tac-Toe games.

## Database

Our website uses a PostgreSQL database through Supabase.

We use SQL files to set up the database and the different features needed for our website.

The database stores information such as student profiles, likes, matches, messages and game data so they are saved and do not dissapear.

## Authentication

We use Supabase authentication for signing up and logging into our website.

We also use email validation to check that the email entered follows the correct ATU student email format so that they need the g then numbers from ATU student accounts.

## Communication Between Frontend and Backend

When a user carries does anything on our website, JavaScript communicates with Supabase to get or save the information needed.

For example, when a student sends a match a message, the message is sent to Supabase and saved in the database so that the matched student can receive it.

## Repository Structure

src/ 

.github/

tests/ 

docs/

README.md 

.gitignore 


## Architecture Diagram

```mermaid
flowchart TD
    A[User] --> B[Web Browser]
    B --> C[HTML CSS and JavaScript]
    C <--> D[Supabase]
    D <--> E[PostgreSQL Database]
    D <--> F[Authentication]
    D <--> G[Profile Picture Storage]
    E --> H[Student Profiles]
    E --> I[Matches]
    E --> J[Messages]
    E --> K[Tic-Tac-Toe]
```

