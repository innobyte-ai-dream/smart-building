# 🚀 Deployment Guide

## Option 1: Vercel (Recommended - Fastest)

### Steps:
1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Click "New Project"
4. Import your GitHub repository
5. Click "Deploy"

**Done!** Your demo will be live at `your-project.vercel.app`

### Vercel Advantages:
- ✅ Free tier available
- ✅ Automatic SSL
- ✅ Global CDN
- ✅ Instant deployment
- ✅ Preview URLs for every commit

---

## Option 2: Netlify

### Steps:
1. Build project: `npm run build`
2. Go to [netlify.com](https://netlify.com)
3. Drag and drop the `.next` folder
4. Deploy!

---

## Option 3: Manual Hosting

### Requirements:
- Node.js 18+ runtime
- PM2 or similar process manager

### Commands:
```bash
# Install dependencies
npm install

# Build
npm run build

# Start production server
npm start
# Server runs on port 3000
```

### Using PM2:
```bash
npm install -g pm2
pm2 start npm --name "smart-building" -- start
pm2 save
```

---

## Environment Variables

No environment variables required for this demo!  
All data is mocked client-side.

---

## Performance Optimization

The built demo includes:
- ✅ Static page pre-rendering
- ✅ Code splitting
- ✅ Minified assets
- ✅ Optimized 3D rendering

**Build size:** ~92 KB First Load JS

---

## Custom Domain Setup

### Vercel:
1. Go to Project Settings
2. Click "Domains"
3. Add your domain
4. Update DNS records

### Netlify:
1. Go to Site Settings
2. Click "Domain Management"
3. Add custom domain

---

## Troubleshooting

### Build fails?
```bash
rm -rf node_modules .next
npm install
npm run build
```

### Port 3000 already in use?
```bash
PORT=3001 npm start
```

### 3D scene not loading?
- Check browser console for errors
- Ensure WebGL is enabled
- Try different browser (Chrome recommended)

---

## Quick Deploy Commands

```bash
# Deploy to Vercel (from CLI)
npm i -g vercel
vercel

# Deploy to Netlify (from CLI)
npm i -g netlify-cli
netlify deploy --prod
```

---

## Support

For deployment issues:
📧 acework2u@gmail.com

---

**Happy Deploying! 🚀**
