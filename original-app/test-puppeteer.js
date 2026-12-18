import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.error('PAGE ERROR:', error.message));

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  
  await page.type('input[placeholder="Digite seu nome"]', 'Test Name');
  
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach(b => {
      if (b.innerText.includes('Continuar')) b.click();
    });
  });
  
  await new Promise(r => setTimeout(r, 1000));
  
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach(b => {
      if (b.innerText.includes('Homem')) b.click();
    });
  });
  
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach(b => {
      if (b.innerText.includes('Finalizar')) b.click();
    });
  });
  
  await new Promise(r => setTimeout(r, 1000));
  
  const bodyText = await page.evaluate(() => document.body.innerText);
  console.log('BODY TEXT:', bodyText);
  
  await browser.close();
})();
