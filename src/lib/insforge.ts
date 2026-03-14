import { createClient } from '@insforge/sdk';

const baseUrl = 'https://w2q9j73r.us-east.insforge.app';
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3OC0xMjM0LTU2NzgtOTBhYi1jZGVmMTIzNDU2NzgiLCJlbWFpbCI6ImFub25AaW5zZm9yZ2UuY29tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzNjM3MjV9.LEbkkxGfXJFcvBWvdpvh2epQXXJKCys0uyzRn3l3UJU'; // This is the correct anon key

export const insforge = createClient({
  baseUrl,
  anonKey
});
