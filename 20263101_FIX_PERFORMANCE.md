# Plan: แก้ไขปัญหา Dev Server ช้า

## สรุปปัญหา
- `npm run dev` ใช้เวลา **5+ นาที** กว่าจะโหลดหน้าแรกได้
- Startup: 134 วินาที, Page compile: 3+ นาที
- สาเหตุหลัก: Next.js 16 ใช้ Turbopack เป็น default + `transpilePackages` สำหรับ three.js

## Root Cause
1. **Turbopack default**: Next.js 16 เปลี่ยนมาใช้ Turbopack เป็น default
2. **transpilePackages**: การ transpile `three`, `@react-three/fiber`, `@react-three/drei` ช้ามากกับ Turbopack
3. **Package size**: three.js ecosystem มีขนาดใหญ่ (~1MB+ source code)

## Solution

### Step 1: ใช้ Webpack แทน Turbopack
แก้ไข `package.json` - เพิ่ม `--webpack` flag:
```json
"scripts": {
  "dev": "next dev --webpack",
  ...
}
```

### Step 2: ลบ transpilePackages
แก้ไข `next.config.js` - ลบ transpilePackages ออก:
```javascript
const nextConfig = {
  reactStrictMode: true,
  // ไม่ต้องมี transpilePackages - three.js เป็น ESM แล้ว
}
```

### Step 3: เพิ่ม Webpack optimization
แก้ไข `next.config.js`:
```javascript
const nextConfig = {
  reactStrictMode: true,
  webpack: (config, { dev }) => {
    if (dev) {
      // Skip source maps for faster dev builds
      config.devtool = 'eval';
    }
    return config;
  },
}
```

## Files to Modify
1. `package.json`
2. `next.config.js`

## Verification
1. รัน `npm run dev`
2. ตรวจสอบว่าแสดง "webpack" ไม่ใช่ "Turbopack"
3. เวลา startup ควรเร็วขึ้น (target: < 30 วินาที)
4. เปิด http://localhost:3000 ตรวจสอบว่า 3D scene ทำงานปกติ
5. ทดสอบ click equipment ว่า interactive ยังใช้งานได้

## Rollback Plan
หากมีปัญหา ให้เพิ่ม transpilePackages กลับมา:
```javascript
transpilePackages: ['three', '@react-three/fiber', '@react-three/drei']
```

---

**Developer:** ANON DECHPALA
