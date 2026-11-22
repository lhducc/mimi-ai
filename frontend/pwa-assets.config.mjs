// Export sizes from the existing MiMi artwork; no new logo or mascot is generated.
export default {
  images: ['public/icons/mimi-app-icon.png'],
  preset: {
    transparent: { sizes: [64, 192, 512], padding: 0, favicons: [[48, 'favicon.ico']] },
    maskable: { sizes: [512], padding: 0.12, resizeOptions: { fit: 'contain', background: '#ac36cf' } },
    apple: { sizes: [180], padding: 0, resizeOptions: { fit: 'contain', background: '#ac36cf' } },
  },
  headLinkOptions: { basePath: '/icons/', preset: '2023' },
}
