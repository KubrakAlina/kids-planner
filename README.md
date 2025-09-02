# Kids Planner - Updated Starter

Local fullstack starter project (Express backend + React/Vite frontend) with:
- Simple local auth (token in sessions JSON + localStorage)
- Parent and Child roles
- Tasks and Rewards with one-time/recurring types
- Reward redemption flow with parent approval (reward marked as received)
- Automatic redirect to dashboard if already logged in
- SCSS styles and structure for further customization

## Run
In two terminals:

### Backend
cd server
npm install
npm start
Server runs at http://localhost:3001

### Frontend
cd client
npm install
npm run dev
Client runs at http://localhost:5173

## Notes
- This is for local development only. Passwords are stored in cleartext intentionally for simplicity.
- Data stored in server/data/*.json
