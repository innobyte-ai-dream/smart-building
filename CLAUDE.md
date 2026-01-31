# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
npm run dev      # Start development server on http://localhost:3000
npm run build    # Build for production
npm start        # Start production server
npm run lint     # Run ESLint
```

## Architecture Overview

This is a Next.js 16 application demonstrating an interactive 3D building management system. It's a single-page demo app with no backend—all data is mocked client-side.

### Key Technology Stack
- **Next.js 16** with App Router
- **React Three Fiber** + **Three.js** for 3D rendering
- **Tailwind CSS** with custom color tokens
- **TypeScript** with strict mode
- **Zustand** for state management (ready to use in `store/`)

### Application Structure

```
app/
├── layout.tsx      # Root layout with metadata
├── page.tsx        # Main dashboard UI, equipment panels, and state
└── globals.css     # Tailwind base + glass-effect utility

components/
└── Scene/
    └── Scene3D.tsx # 3D building visualization with React Three Fiber
```

### 3D Scene Architecture

The 3D visualization in `Scene3D.tsx`:
- Uses `dynamic()` import with `ssr: false` (client-only rendering)
- `Building` component renders a 5-floor structure using `boxGeometry` meshes
- `EquipmentMarker` components represent clickable HVAC, elevator, and water tank equipment
- Equipment status drives color and glow effects (green=online, yellow=warning, red=critical)
- Clicking equipment triggers `onEquipmentClick` callback to update the main page state

### Custom Tailwind Colors

Defined in `tailwind.config.js`:
- **Primary**: `primary-navy`, `primary-teal`, `primary-light`
- **Status**: `status-normal` (green), `status-warning` (yellow), `status-critical` (red), `status-inactive` (gray)
- **Background**: `bg-dark`, `bg-card`

The `glass-effect` utility class applies backdrop blur with semi-transparent background.

### Path Alias

Use `@/*` for imports from project root (configured in tsconfig.json):
```typescript
import Scene3D from '@/components/Scene/Scene3D';
```
