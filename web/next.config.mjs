const api = process.env.API_URL || 'http://localhost:4000';

export default {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${api}/api/:path*` },
      { source: '/uploads/:path*', destination: `${api}/uploads/:path*` },
    ];
  },
};
