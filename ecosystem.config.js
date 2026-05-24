module.exports = {
  apps: [
    {
      name: "shreejee-library-api",
      script: "index.js",
      instances: 1, // Avoid running multiple WhatsApp socket instances
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
      },
      error_file: "./logs/pm2-error.log",
      out_file: "./logs/pm2-out.log"
    },
    {
      name: "shreejee-library-admin",
      script: "npm",
      args: "run start",
      cwd: "./admin",
      instances: "max", // Next.js is stateless, can run across cores
      exec_mode: "cluster",
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: "production",
        PORT: 3001
      }
    }
  ]
};
