(() => {
  const button = document.querySelector('.copy-email');
  const address = document.getElementById('email-address');
  const label = button.querySelector('span');
  const initial = label.textContent;
  let reset;

  button.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(address.textContent);
      label.textContent = 'Copied!';
    } catch {
      address.hidden = false;
      const selection = window.getSelection();
      selection.selectAllChildren(address);
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      address.hidden = true;
      selection.removeAllRanges();
      if (!copied) window.prompt("Copy email address", address.textContent);
      label.textContent = copied ? 'Copied!' : initial;
    }
    reset = setTimeout(() => { label.textContent = initial; }, 3000);
  });
})();
