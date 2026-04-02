import fs from 'fs';

async function fetchSchema() {
  const url = 'https://xijeogamkilmlkxgtprv.supabase.co/rest/v1/';
  const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhpamVvZ2Fta2lsbWxreGd0cHJ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NTM4MzcsImV4cCI6MjA5MDUyOTgzN30.L8zT-0kfUxURhghYqKB7UzcBBKdhuc2t-X_rgksHZhw';

  try {
    const response = await fetch(url, {
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`
      }
    });

    if (!response.ok) {
        const text = await response.text();
        fs.writeFileSync('error.log', `Status: ${response.status}\nBody: ${text}`);
        console.log('Error written to error.log');
        return;
    }

    const data = await response.json();
    fs.writeFileSync('schema.json', JSON.stringify(data, null, 2));
    console.log('Schema written to schema.json');

  } catch(error) {
    fs.writeFileSync('error.log', `Exception: ${error.message}`);
    console.log('Exception written to error.log');
  }
}

fetchSchema();
