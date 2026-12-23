export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
}[character]));

export const createDataTableButtons = (exportColumns, excelText = "Excel") => {
    return [
        { extend: "copyHtml5", text: "Copy", exportOptions: { columns: [...exportColumns] } },
        { extend: "csvHtml5", text: "CSV", exportOptions: { columns: [...exportColumns] } },
        { extend: "excelHtml5", text: excelText, exportOptions: { columns: [...exportColumns] } },
        { extend: "pdfHtml5", text: "PDF", exportOptions: { columns: [...exportColumns] } },
        { extend: "print", text: "Print", exportOptions: { columns: [...exportColumns] } },
        { extend: "colvis", text: "Columns" },
    ];
};
