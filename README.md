# Code Editor / AI Playground Architecture

This project is a browser-based code playground and project manager built with Next.js, Prisma, MongoDB, NextAuth, Monaco Editor, and the WebContainer API. In simple terms: it lets a user sign in, create a playground based on a starter template, edit files in a visual editor, save the project state, and preview the app live in a sandboxed browser runtime.

The app is not just a text editor. It is a full-stack “project workspace” where:

- users authenticate and manage accounts
- projects are stored in MongoDB
- starter templates are converted into structured file trees
- files are edited in Monaco
- the file structure is kept in sync with the backend
- the app is mounted in a browser-based WebContainer and previewed live

---

## 1. High-level architecture

```text
User Browser
   |
   v
Next.js App Router
   |
   +--> Auth layer (NextAuth + Prisma + MongoDB)
   |
   +--> Dashboard and Project management
   |
   +--> Playground editor UI
   |      |
   |      +--> Monaco editor
   |      +--> File tree explorer
   |      +--> Save/load project state
   |
   +--> API route for template loading
   |
   +--> WebContainer preview runtime
             |
             +--> template JSON converted to filesystem
             +--> npm install
             +--> preview server in iframe

Persistence:
   Prisma + MongoDB
   - User
   - Account
   - Playground
   - TemplateFile

Templates:
   starter-templates/*
   - react
   - nextjs
   - angular
   - vue
   - express-simple
   - hono-nodejs-starter
```

The app has a clear separation between:

1. Frontend UI and route rendering
2. Auth and session management
3. Database persistence
4. Template generation and project structure modeling
5. Browser runtime preview using WebContainer

---

## 2. Core idea of the project

This is a project creation and coding environment. A user creates a playground from a template, and the system stores that project as structured JSON-like file metadata in the database. The editor loads that structure, lets the user update files, and saves the entire file tree back to the database.

Each project is basically a virtual file system:

- root folder
- nested folders
- files with filename + extension + content

That structure is defined in the TypeScript model in the playground utilities and is then transformed into the format required by the browser runtime.

---

## 3. Top-level project structure

```text
.
├─ app/                          # Next.js App Router pages and API routes
├─ components/                  # reusable UI primitives, theme provider, custom UI wrappers
├─ generated/                   # generated Prisma client output
├─ hooks/                       # custom frontend hooks (mostly app-wide utilities)
├─ lib/                         # shared service/config utilities
├─ modules/                     # feature-based modules: auth, dashboard, playground, webcontainer
├─ prisma/                      # Prisma schema and database config
├─ public/                      # static assets
├─ starter-templates/           # base project templates used to create playgrounds
├─ output/                      # generated runtime JSON snapshots of templates
├─ auth.ts                      # NextAuth entry point
├─ auth.config.ts               # auth providers and credential strategy
├─ routes.ts                    # auth route guard config
├─ proxy.ts                     # middleware-style auth proxy / old protection layer
├─ package.json                 # project dependencies and scripts
├─ tsconfig.json                # TypeScript config
├─ next.config.ts               # Next.js config
├─ README.md                    # architecture documentation
└─ ...
```

---

## 4. Root-level files and what they do

### package.json
This is the project manifest. It defines:

- Next.js app dependencies
- Prisma integration
- Monaco editor
- Auth libraries
- WebContainer API
- xterm terminal support
- shadcn/ui component dependencies

Important scripts:

- npm run dev -> start the Next.js development app
- npm run build -> build the application for production
- npm run start -> serve the production build
- npm run lint -> lint the project

### auth.ts
This is the central NextAuth setup file.

It imports the Prisma adapter and the auth config, then creates:

- handlers for API auth routes
- signIn and signOut helpers
- auth() for server-side session access

It sets:

- Prisma adapter for MongoDB
- JWT session strategy
- a session callback that attaches the user id to the session user object

This is the most important authentication entry point in the app.

### auth.config.ts
This configures all authentication strategies.

It includes:

- GitHub OAuth provider
- Google OAuth provider
- Credentials provider for email/password login

For credentials login, it:

- reads email and password from submitted form data
- looks up the user in MongoDB
- compares the submitted password with the stored hash using bcrypt
- returns the user if valid

This is the authentication logic behind the sign-in form.

### lib/db.ts
This file creates a singleton Prisma client.

It ensures just one Prisma instance is used across the app instead of creating many clients. This is important for performance and connection reuse in a Next.js app.

### lib/executeAction.ts
This is a helper wrapper for server actions.

It prevents unexpected errors from crashing server actions and standardizes responses in a success/failure format. It also checks for redirect errors so Next.js can still perform normal redirects.

### lib/template-path.ts
This file maps template names to their filesystem directory paths.

Example:

- REACT -> /starter-templates/react
- NEXTJS -> /starter-templates/nextjs
- EXPRESS -> /starter-templates/express-simple

This is the bridge between the database template enum and the actual template code stored in the project.

### routes.ts
This defines route policies:

- publicRoutes
- authRoutes
- apiAuthPrefix
- DEFAULT_LOGIN_REDIRECT

It is used by middleware-like auth protection. It decides which pages should be open to guests and where logged-in users should be redirected.

### proxy.ts
This file contains an auth proxy / middleware-style guard that checks the request path and redirects unauthenticated users. It is conceptually part of the authentication gate for the app, although the project appears to rely more directly on the NextAuth route middleware setup.

---

## 5. The database model: Prisma and MongoDB

The schema is defined in prisma/schema.prisma.

### User model
Represents a person who signs into the app. It stores:

- id
- name
- email
- hashedPassword
- emailVerified
- image
- role
- createdAt / updatedAt

The User also has a one-to-many relation with Playgrounds and a one-to-many relation with Account records.

### Account model
Stores external auth provider accounts such as Google or GitHub. It includes:

- provider
- providerAccountId
- access/refresh tokens
- userId relation

This is required by NextAuth when using OAuth providers.

### Playground model
This is the heart of the project management part of the app.

A playground represents a project created by a user and includes:

- title
- description
- template
- starred
- createdAt / updatedAt
- userId

It belongs to a user and can contain a template file tree.

### TemplateFile model
Stores the actual file structure of a project as JSON content.

This is very important because the app does not store each file as a separate database record. Instead, it stores the whole template tree as JSON in a single record linked to a Playground.

This design makes it easy to:

- save / update the entire workspace tree
- load a project back into the editor
- keep the runtime and database in sync

---

## 6. Authentication flow

The authentication path is:

```text
User enters email/password
        |
        v
Sign-in page
        |
        v
auth.config.ts Credentials provider
        |
        v
db.user.findUnique({ email })
        |
        +--> hash check with bcrypt
        |
        v
success => session created with NextAuth
```

The auth system also supports Google and GitHub login through OAuth providers.

The requests are handled by:

- app/api/auth/[...nextauth]/route.ts
- auth.ts
- auth.config.ts

The app then uses session data to know which user is currently viewing the dashboard and which playgrounds belong to them.

---

## 7. App router architecture

### app/(root)/layout.tsx
This is the landing-shell layout for the public landing page.

It gives the home page a background animation layer using Strands and centers the children content.

### app/(root)/page.tsx
This is the landing page. It is a marketing home screen with a big heading and a button directing the user to the sign-in flow.

### app/(auth)/auth/sign-in/page.tsx
This route renders the sign-in UI. It exposes:

- email/password form
- GitHub button
- Google button

It uses server actions to call signIn for OAuth providers.

### app/(auth)/auth/sign-up/page.tsx
This route renders the registration UI. It creates a new user using signUpWithCreds and then automatically signs the user in to the dashboard.

### app/dashboard/layout.tsx
This layout is a dashboard shell. It:

- fetches the current user’s playgrounds
- maps the template enum to icon files
- passes them to DashboardSidebar

This gives the sidebar a real list of the user’s recent projects.

### app/dashboard/page.tsx
This is the main dashboard page. It loads all playgrounds for the current user and renders:

- AddNewButton
- AddRepo
- ProjectTable
- EmptyState if there are no projects
- Logout button

This is the central “project overview” page.

### app/playground/[id]/page.tsx
This is the most important UI route in the project. It composes the whole editing environment.

It is responsible for:

- loading project data by id
- loading the runtime file tree from the database or API
- managing open files and tabs
- saving edited file content
- showing the file explorer
- showing the Monaco editor
- optionally showing the live preview panel
- starting and controlling the WebContainer sandbox

This is the main application workspace page.

### app/api/auth/[...nextauth]/route.ts
This is the route that implements auth endpoints required by NextAuth.

It exports:

- GET
- POST

This is how NextAuth handles login/logout/session flows.

### app/api/template/[id]/route.tsx
This route loads a project template from the base folder and returns JSON tree data.

The flow is:

- look up the Playground by id
- determine which starter template was chosen
- build the path to the template folder
- convert the directory into a JSON structure
- validate the data
- return it as a response

This is how the frontend can “load the raw project skeleton” for a selected template.

---

## 8. Dashboard and project management module

### modules/dashboard/actions/index.ts
This is the database layer for playgrounds.

Functions:

- getAllPlaygroundForCurrentUser
- createPlayground
- deletePlayground
- updatePlayground
- duplicatePlayground

These functions are used directly by the dashboard UI. They determine which projects belong to the logged-in user and create/modify/delete those records.

### modules/dashboard/components/AddNewButton.tsx
This creates a new project. It opens a template selection modal and, after a template is chosen, calls the server action to create the playground in the database and navigates the user to the new playground editor.

### modules/dashboard/components/ProjectTable.tsx
This rendered table shows all projects in a user-friendly dashboard. It allows the user to:

- open a project
- open in a new tab
- edit title/description
- duplicate a project
- copy the project URL
- delete the project

This is the main list/table UI for project management.

### modules/dashboard/components/DashboardSidebar.tsx
This is the left navigation bar. It displays:

- Home
- Dashboard
- Starred playgrounds
- Recent playgrounds
- settings entry

It is tightly connected to the current URL and the project list loaded from the server.

### modules/dashboard/components/AddRepoButton.tsx
This likely provides a way to add a repo/project from outside the template flow. The project does not fully rely on it for the main runtime, but it is part of the dashboard’s project onboarding workflow.

### modules/dashboard/types.ts
Defines the TypeScript interfaces for:

- User
- Project
- data

This keeps the dashboard typed and consistent with Prisma models.

---

## 9. Authentication module

### modules/auth/actions/index.ts
This is the server-side auth API layer for this app.

Functions:

- getUserById
- getAccountById
- currentUser
- loginWithCreds
- signUpWithCreds

This module plays the bridge role between the UI and the database/auth system.

### modules/auth/componenets/SignInForm.tsx
This is the client login form component. It submits email/password to the server action and then redirects to the dashboard if successful.

### modules/auth/componenets/LogoutButton.tsx
This is a small button component that logs the current user out using NextAuth.

---

## 10. Playground module: the editing engine

This is the most important feature set in the app.

### modules/playground/actions/index.ts
This holds the project persistence functions for a playground:

- getPlaygroundByID
- saveAndUpdatePlayground

It loads the project metadata and saves the JSON representation of the workspace tree back into the database.

### modules/playground/lib/path-to-json.ts
This is the file-system-to-JSON conversion engine.

It recursively scans a folder and converts it into this structure:

```ts
{
  folderName: string,
  items: [
    { filename, fileExtension, content },
    { folderName, items: [...] }
  ]
}
```

The functions include:

- scanTemplateDirectory
- processDirectory
- saveTemplateStructureToJson
- readTemplateStructureFromJson

This is the project’s backbone. It turns a real folder structure into a JSON document, then the app can store and edit that document without touching the actual OS files in the browser.

### modules/playground/lib/index.ts
This is a utility layer for file path resolution and file ID generation.

Functions:

- findFilePath
- generateFileId

These help the app identify files uniquely within nested folder trees.

### modules/playground/lib/editor-config.ts
This configures Monaco Editor.

It provides:

- language detection by file extension
- Monaco theme definition
- IntelliSense compiler options
- editor settings (font, tabs, folding, line numbers, bracket matching, etc.)

This gives the IDE-like editing experience.

### modules/playground/hooks/usePlayground.ts
This hook manages the loaded project state.

It does two main things:

- load a playground by id from the database or API
- save the current template tree back to the database

It sets the state variables for:

- playgroundData
- templateData
- isLoading
- error

### modules/playground/hooks/useFileExplorer.ts
This is the state manager for open files, tabs, and operations on the file tree.

It uses Zustand to store:

- activeFileID
- openFiles
- templateData
- editorContent

It provides operations for:

- openFile
- closeFile
- closeAllFiles
- handleAddFolder
- handleAddFile
- handleDeleteFile
- handleDeleteFolder
- handleRenameFile
- handleRenameFolder
- updateFileContent

This is the “workspace memory” of the editing experience.

### modules/playground/components/playground-explorer.tsx
This is the file explorer sidebar. It renders nested folders and files like a project tree.

It supports:

- add file
- add folder
- rename file/folder
- delete file/folder
- click to open file

This is the visual representation of the project file system.

### modules/playground/components/playground-editor.tsx
This wraps Monaco Editor and binds it to the currently selected file.

It updates the editor language based on the file extension and lets the user edit it in place.

### modules/playground/components/dialogs/*
These dialogs support file/folder creation and rename flows. They are UI forms attached to the explorer.

Files include:

- new-file-dialog.tsx
- new-folder-dialog.tsx
- rename-file-dialog.tsx
- rename-folder-dialog.tsx
- delete-dialog.tsx
- confirmation-dialog.tsx

They are essentially the execution layer for the file tree actions.

---

## 11. WebContainer runtime: live preview environment

This is the part that makes the project feel like a real browser app builder.

### modules/webcontainer/hooks/useWebContainer.ts
This bootstraps the browser-based WebContainer runtime.

It does:

- create a WebContainer instance
- expose the filesystem object
- provide a file-writing helper for files inside the sandbox

This gives the app an isolated Node environment running in the browser.

### modules/webcontainer/hooks/transformer.ts
This converts the project JSON tree into the WebContainer file format.

The tree structure generated by the playground is not directly accepted by WebContainer, so the project recursively transforms nested folders/files into the WebContainer filesystem object:

```ts
{
  directory: {
    src: {
      file: { contents: "..." }
    }
  }
}
```

This is the key translation between the project’s custom representation and the live sandbox runtime.

### modules/webcontainer/components/WebContainerPreview.tsx
This is the live preview engine.

It does the following:

1. waits for WebContainer startup
2. checks if files already exist
3. transforms the current project tree into the sandbox filesystem
4. mounts files into the container
5. runs npm install
6. launches the app with npm run start
7. listens for server-ready
8. renders the preview inside an iframe

It also displays a terminal to show installation and server logs.

### modules/webcontainer/components/terminal.tsx
This is the terminal UI associated with the running the preview environment. It displays logs and command output from the WebContainer session.

---

## 12. How the full application connects together

Here is the practical runtime flow from start to finish:

### User creates an account

- sign-up page calls signUpWithCreds
- it hashes the password with bcrypt
- inserts a user row in MongoDB
- session is created with NextAuth

### User opens the dashboard

- app/dashboard/layout.tsx fetches all playgrounds for the user
- DashboardSidebar receives the project list
- dashboard page renders project cards and tables

### User creates a new playground

- AddNewButton opens the template selection modal
- createPlayground in modules/dashboard/actions saves a new Playground record to MongoDB
- app redirects to /playground/[id]

### Playground page loads

- app/playground/[id]/page.tsx calls usePlayground(id)
- usePlayground fetches Playground by id
- if the project already has a saved JSON tree, it loads it
- otherwise it calls the API route /api/template/[id]

### API route scans the template directory

- app/api/template/[id]/route.tsx resolves the starter-template folder
- saveTemplateStructureToJson recursively scans it
- readTemplateStructureFromJson reads the generated JSON
- the frontend receives the object and renders file explorer + editor

### User edits files

- TemplateFileTree displays the tree
- selecting a file loads it into the editor
- PlaygroundEditor uses Monaco to render the file contents
- useFileExplorer tracks open files and unsaved changes

### User saves changes

- handleSave in app/playground/[id]/page.tsx finds the file path in the tree
- it updates the template data in memory
- it writes the file into the WebContainer filesystem
- it saves the JSON structure to the database via saveAndUpdatePlayground

### User previews the app

- useWebContainer boots the WebContainer
- WebContainerPreview transforms the file tree into WebContainer format
- it runs npm install and starts the app
- it exposes a preview URL and displays it in an iframe

This means the project works as a real live coding sandbox, not just a static file editor.

---

## 13. Shared UI foundation

The project uses a component library structure under components/ui/.

These are generated or reused UI primitives such as:

- button
- input
- card
- dialog
- table
- dropdown-menu
- sidebar
- tooltip
- tabs
- alert
- badge
- toast
- sheet
- resizable panels

These components create the consistent dark modern interface used by the dashboard and editor.

### components/theme-provider.tsx
Configures the application theme system, likely using next-themes.

### components/Strands.jsx
This adds the animated background visual seen on the landing page.

---

## 14. Starter templates

The project supports multiple template families in starter-templates/.

Examples:

- react
- nextjs
- angular
- vue
- express-simple
- hono-nodejs-starter

Each template is a mini project that becomes the base structure of a user’s playground project. The app does not generate code from scratch. It clones the logic of a real starter template and then allows the user to edit it in the browser.

This is a powerful architecture because the app works as a reusable project scaffolding engine.

---

## 15. Why the project is structured this way

The architecture is designed around a few key principles:

- separation of concerns: auth, dashboard, editor, runtime are separate modules
- JSON-first project storage: whole project trees are saved as JSON in MongoDB
- browser sandboxed execution: apps run in WebContainer instead of the host machine
- template-based starter system: users don’t start from zero, they start from a known app skeleton
- single-source of truth for file state: the template tree is the canonical project model

This keeps the app modular and flexible, while still allowing a real-time editing experience.

---

## 16. Summary in one sentence

This project is a full-stack browser-based code sandbox where users sign in, create template-based playgrounds, edit files in a Monaco-driven IDE, persist the structure in MongoDB, and preview the app live in a WebContainer environment.

---

## 17. Practical mental model for understanding the codebase

If you want to understand the project quickly, think of it like this:

- Prisma schema = database definition
- NextAuth = user identity layer
- Dashboard module = project list and CRUD logic
- Playground module = file tree + editor state + persistence
- WebContainer module = browser runtime and live preview
- starter-templates = default app examples

Everything is connected by the project’s central concept: a playground is a structured folder tree that lives in the database and can be edited and run in the browser.

---

## 18. File-to-feature map

```text
app/(root)/page.tsx                  -> landing page
app/(auth)/auth/sign-in/page.tsx    -> sign-in UI
app/(auth)/auth/sign-up/page.tsx    -> sign-up UI
app/dashboard/page.tsx               -> project dashboard
app/playground/[id]/page.tsx         -> main editor workspace
app/api/auth/[...nextauth]/route.ts  -> auth API routes
app/api/template/[id]/route.tsx     -> template loader

auth.ts                              -> central NextAuth factory
auth.config.ts                       -> providers and credentials auth
routes.ts                            -> route guards
lib/db.ts                            -> Prisma singleton
lib/template-path.ts                 -> template path mapping
modules/auth/actions/index.ts        -> auth server actions
modules/dashboard/actions/index.ts   -> playground CRUD data layer
modules/playground/actions/index.ts  -> project fetch + save logic
modules/playground/lib/path-to-json.ts -> file tree conversion logic
modules/playground/hooks/usePlayground.ts -> project loading/saving state
modules/playground/hooks/useFileExplorer.ts -> file tree state and editor actions
modules/playground/components/playground-explorer.tsx -> file sidebar
modules/playground/components/playground-editor.tsx -> Monaco editor panel
modules/webcontainer/hooks/useWebContainer.ts -> runtime startup
modules/webcontainer/hooks/transformer.ts -> JSON-to-container filesystem transform
modules/webcontainer/components/WebContainerPreview.tsx -> preview + installation + runtime
prisma/schema.prisma                 -> database schema
starter-templates/*                 -> starter application scaffolds
```

That is the full architecture of the project, conceptually and practically.
