// Holds a file dropped on the dashboard until the New Document page picks it up.
let pending = null;

export const pendingFile = {
  set: (file) => {
    pending = file;
  },
  take: () => {
    const file = pending;
    pending = null;
    return file;
  },
};
