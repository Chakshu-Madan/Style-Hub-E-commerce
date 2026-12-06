// Turn an Axios error into a message that is safe to show the user
export const getErrorMessage = (err, fallback = "Something went wrong") => {
  if (err.response) return err.response.data?.message || fallback;
  return "Cannot reach the server. Is the backend running?";
};
