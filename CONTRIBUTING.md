# Contributing to FinPulse

Thank you for checking out **FinPulse**! Contributions, bug reports, and feature ideas are welcome.

## Development Workflow
1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Run backend tests before pushing:
   ```bash
   cd backend && mvn test
   ```
3. Verify the frontend builds cleanly:
   ```bash
   cd frontend && npm install && npm run build
   ```
4. Open a Pull Request with a clear summary of your changes.
