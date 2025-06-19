// Function to convert Date format
export function convertDateFormat(dateString: string) {
  if (!dateString) {
    return null;
  }
  const parts = dateString.split("-");

  // Check if we have exactly three parts (year, month, day)
  if (parts.length === 3) {
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];

    // Reassemble in dd-mm-yyyy format
    return `${day}-${month}-${year}`;
  } else {
    console.error("Invalid date format. Expected yyyy-mm-dd.");
    return null;
  }
}
