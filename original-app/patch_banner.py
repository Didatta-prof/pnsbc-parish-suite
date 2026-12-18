import re

with open('src/pages/Home.tsx', 'r') as f:
    code = f.read()

# Add import
code = code.replace("import { format } from 'date-fns';", "import { format } from 'date-fns';\nimport bannerImg from '../assets/banner.png';")

# Change style
code = code.replace("style={{ backgroundImage: `url('/banner.png')`, backgroundColor: 'var(--color-primary)' }}",
                    "style={{ backgroundImage: `url(${bannerImg})`, backgroundColor: 'var(--color-primary)' }}")

with open('src/pages/Home.tsx', 'w') as f:
    f.write(code)
