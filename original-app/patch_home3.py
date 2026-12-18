import re

with open('src/pages/Home.tsx', 'r') as f:
    code = f.read()

code = re.sub(r'<AnimatePresence>.*?</AnimatePresence>', '', code, flags=re.DOTALL)

with open('src/pages/Home.tsx', 'w') as f:
    f.write(code)
