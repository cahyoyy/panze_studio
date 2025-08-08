# Panze Studio

A modern React application built with TypeScript and Vite, featuring Supabase authentication and beautiful UI components from Shadcn/ui. This project demonstrates best practices for building scalable web applications with modern technologies.

## ✨ Features

- 🔐 **Authentication System** - Complete auth flow with Supabase (login, register, password reset)
- 🌓 **Theme Support** - Dark/light mode toggle with system preference detection
- 🎨 **Modern UI** - Beautiful components built with Shadcn/ui and Radix UI
- 📱 **Responsive Design** - Mobile-first approach with Tailwind CSS
- ⚡ **Fast Development** - Vite for lightning-fast HMR and builds
- 🛡️ **Type Safety** - Full TypeScript support for better developer experience
- 📊 **Data Visualization** - Charts and analytics with Recharts
- 🎯 **Accessibility** - WCAG compliant components from Radix UI

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- A Supabase account and project

### Installation

1. Clone the repository
```bash
git clone https://github.com/yourusername/panze_studio.git
cd panze_studio
```

2. Install dependencies
```bash
npm install
# or
yarn
```

3. Set up your Supabase environment:

**Option 1: Use the setup script (recommended):**
```bash
node setup-env.mjs
```
This interactive script will guide you through setting up your Supabase credentials and test the connection.

**Option 2: Manual setup:**
Create a `.env.local` file in the root directory with your Supabase credentials:
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

⚠️ **IMPORTANT:** Make sure to include the `https://` prefix in the URL!

You can find these values in your Supabase project dashboard under Project Settings > API.

4. Start the development server
```bash
npm run dev
# or
yarn dev
```

## Authentication Flow

- **Login**: Users can log in with their email and password
- **Register**: New users can create an account
- **Forgot Password**: Users can request a password reset link
- **Reset Password**: Users can set a new password after clicking the reset link

## Theming

The application supports dark and light modes using the ThemeProvider from Shadcn UI. Users can toggle between themes using the sun/moon icon in the header.

## 🛠️ Technologies Used

### Frontend
- **React 19** - Modern React with latest features
- **TypeScript** - Type-safe JavaScript for better development experience
- **Vite** - Fast build tool and development server
- **Tailwind CSS 4** - Utility-first CSS framework
- **React Router** - Client-side routing

### UI Components
- **Shadcn/ui** - Beautiful and accessible React components
- **Radix UI** - Low-level UI primitives
- **Lucide React** - Beautiful & consistent icon toolkit
- **Recharts** - Composable charting library

### Backend & Database
- **Supabase** - Open source Firebase alternative
- **Supabase Auth** - Authentication and user management

### Development Tools
- **ESLint** - Code linting and formatting
- **TypeScript ESLint** - TypeScript-specific linting rules

## 📁 Project Structure

```
panze_studio/
├── public/                 # Static assets
├── src/
│   ├── components/        # Reusable UI components
│   │   ├── ui/           # Shadcn/ui components
│   │   └── ...           # Custom components
│   ├── hooks/            # Custom React hooks
│   ├── lib/              # Utility functions and configurations
│   ├── pages/            # Page components
│   ├── types/            # TypeScript type definitions
│   └── main.tsx          # Application entry point
├── .env.local            # Environment variables (not committed)
├── setup-env.mjs         # Environment setup script
├── vite.config.ts        # Vite configuration
└── tailwind.config.js    # Tailwind CSS configuration
```

## 🚀 Deployment

### Build for Production

```bash
npm run build
# or
yarn build
```

The build artifacts will be stored in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
# or
yarn preview
```

### Environment Variables for Production

Make sure to set up the following environment variables in your deployment platform:

- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you have any questions or run into issues, please open an issue on GitHub or contact the maintainers.

## 🙏 Acknowledgments

- [Shadcn/ui](https://ui.shadcn.com/) for the beautiful component library
- [Supabase](https://supabase.com/) for the backend infrastructure
- [Vite](https://vitejs.dev/) for the amazing build tool
- [Tailwind CSS](https://tailwindcss.com/) for the utility-first CSS framework
