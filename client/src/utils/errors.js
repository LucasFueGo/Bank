export const getErrorMessage = (err, fallback) =>
    err?.response?.data?.error ?? err?.error ?? fallback;