module.exports = {
  apps: [
    {
      name: 'kyzamtar-edu',
      script: '.next/standalone/server.js',
      cwd: '/opt/projects/kyzamtar-edu',
      instances: 1,
      exec_mode: 'fork',
      node_args: '--max-old-space-size=256',
      max_memory_restart: '320M',
      env: {
        NODE_ENV: 'production',
        PORT: '3140',
        HOSTNAME: '127.0.0.1',
      },
    },
  ],
};
