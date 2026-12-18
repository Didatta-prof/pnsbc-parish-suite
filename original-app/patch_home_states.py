import re

with open('src/pages/Home.tsx', 'r') as f:
    code = f.read()

states = """  const [notificationsEnabled, setNotificationsEnabled] = useState(typeof window !== 'undefined' && 'Notification' in window ? Notification.permission === 'granted' : false);
  const [missasData, setMissasData] = useState<Missa[]>([]);
  const [loadingMissas, setLoadingMissas] = useState(false);
  const [eventsData, setEventsData] = useState<Evento[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
"""

code = code.replace("  const [notificationsEnabled, setNotificationsEnabled] = useState(typeof window !== 'undefined' && 'Notification' in window ? Notification.permission === 'granted' : false);", states)

# Also there's no useEffect to call fetchMissas inside Home if it was removed
# Let's add it back. We just want it to load the first missa.
code = re.sub(r"const fetchMissas = async \(\) => \{[\s\S]*?\};", 
              r"""const fetchMissas = async () => {
    setLoadingMissas(true);
    try {
      const data = await loadMissas();
      setMissasData(data);
    } catch (e) { console.error(e); } finally { setLoadingMissas(false); }
  };
  
  useEffect(() => {
    fetchMissas();
  }, []);""", code)

with open('src/pages/Home.tsx', 'w') as f:
    f.write(code)
