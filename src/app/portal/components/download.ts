/** Saves text as a file. It is made in the page: nothing is asked of a server. */
export const download = (name: string, type: string, text: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(link);
    link.click();
    link.remove();
    // Safari reads the file after the click returns.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
