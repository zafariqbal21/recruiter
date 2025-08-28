const fs = require('fs');
const path = require('path');

// Create a simple SVG icon
const svgIcon = `
<svg width="256" height="256" xmlns="http://www.w3.org/2000/svg">
  <rect width="256" height="256" fill="#4A90E2"/>
  <circle cx="128" cy="128" r="80" fill="white"/>
  <text x="128" y="140" font-family="Arial, sans-serif" font-size="60" font-weight="bold" text-anchor="middle" fill="#4A90E2">R</text>
  <text x="128" y="200" font-family="Arial, sans-serif" font-size="16" text-anchor="middle" fill="white">Recruitment</text>
</svg>
`;

// Write SVG icon
fs.writeFileSync(path.join(__dirname, 'assets', 'icon.svg'), svgIcon);

console.log('Icon created successfully!');
console.log('Note: For production, you should create proper .ico, .icns, and .png files');
console.log('You can use online converters to convert the SVG to the required formats'); 