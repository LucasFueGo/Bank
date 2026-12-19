import { useState } from "react";
import { csvService } from '@/controller/csvService';
import { Button } from '@/components/ui/Button';

const CsvUpload = ({onSuccess}) => {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try{
      await csvService.uploadCsv(formData);
      if(onSuccess) onSuccess();
    } catch (e) {
      setStatus("Erreur réseau");
    }

  };

  return (
    <div className="w-full bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
      <h2 className="text-xl font-bold text-gray-900 mb-4 text-center">Importer un Csv</h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label
            htmlFor="csv-file-input"
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-100"
          >
            Choisir un fichier CSV
          </label>

          <span className="ml-2 text-sm text-gray-500">
            {file ? file.name : "Aucun fichier sélectionné"}
          </span>

          <input
            id="csv-file-input"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />     
        </div>

        <Button type="submit" disabled={!file} className="w-full py-2 mt-2">
            Importer
        </Button>
        <p>{status}</p>
      </form>
    </div>
    
  );
}

export default CsvUpload;