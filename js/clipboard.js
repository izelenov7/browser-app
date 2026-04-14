window.copyToClipboard = async function(text) {
  if (!text || typeof text !== 'string') {
    console.error('Invalid text for copying:', text);
    return false;
  }

  try {
    // Clear clipboard first (if possible)
    try {
      await navigator.clipboard.writeText('');
    } catch (clearError) {
      console.warn('Could not clear clipboard:', clearError.message);
    }

    // Small delay to ensure clearing
    await new Promise(resolve => setTimeout(resolve, 10));

    // Try modern clipboard API first
    await navigator.clipboard.writeText(text);
    console.log(
      'Text copied successfully using clipboard API:',
      text.substring(0, 50) + (text.length > 50 ? '...' : '')
    );
    return true;
  } catch (error) {
    console.warn('Clipboard API failed, trying fallback:', error.message);
    return fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  try {
    // Remove any existing temporary textareas
    document.querySelectorAll('textarea[data-temp-copy]').forEach(el => el.remove());

    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    textArea.style.top = '-9999px';
    textArea.setAttribute('data-temp-copy', 'true');
    document.body.appendChild(textArea);

    // Clear selection first
    window.getSelection().removeAllRanges();

    textArea.focus();
    textArea.select();

    const result = document.execCommand('copy');

    // Clear selection after copy
    window.getSelection().removeAllRanges();

    // Remove the temporary element
    document.body.removeChild(textArea);

    if (result) {
      console.log('Text copied successfully using fallback method');
    } else {
      console.error('Fallback copy method failed');
    }

    return result;
  } catch (error) {
    console.error('Fallback copy method error:', error);
    // Clean up on error
    document.querySelectorAll('textarea[data-temp-copy]').forEach(el => el.remove());
    return false;
  }
}
