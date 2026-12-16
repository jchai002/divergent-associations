const CONFIG = {
  NEXT_PUBLIC_DA_API_BASE_URL:
    process.env.NEXT_PUBLIC_DA_API_BASE_URL || 'http://localhost:8000/api',
  NEXT_PUBLIC_BASE_URL:
    process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3001',
};

export default CONFIG;
