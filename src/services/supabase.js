import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ldhdyvpabbmtlzyqrlpl.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkaGR5dnBhYmJtdGx6eXFybHBsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwNDcwNjAsImV4cCI6MjA4OTYyMzA2MH0.nMAfI0HRIWkaFAty1c0jVImSSdUxVfP3MYpGT4YHE1E'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
