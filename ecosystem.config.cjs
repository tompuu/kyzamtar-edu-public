module.exports = {
  apps: [
    {
      name: 'kyzamtar-edu',
      cwd: '/opt/projects/kyzamtar-edu',
      script: '.next/standalone/server.js',
      node_args:
        '--max-old-space-size=256 --env-file=/opt/projects/kyzamtar-edu/.env',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        PORT: '3140',
        HOSTNAME: '127.0.0.1',
      },
      merge_logs: true,
      time: true,
      out_file: '/opt/projects/kyzamtar-edu/logs/pm2-out.log',
      error_file: '/opt/projects/kyzamtar-edu/logs/pm2-error.log',
    },
  ],
};
