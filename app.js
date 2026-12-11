// Isi dengan alamat kontrak hasil deploy di Remix
const CONTRACT_ADDRESS = "ISI_ALAMAT_KONTRAK_DI_SINI";

const ABI = [
  "function jumlahPesan() view returns (uint256)",
  "function getPesan(uint256 id) view returns (address pengirim, string nama, string isi)",
  "function tulisPesan(string nama, string isi)"
];

let kontrak, akun;
const $ = (id) => document.getElementById(id);

function tampilPesan(teks, jenis) {
  $("pesan").textContent = teks;
  $("pesan").className = "pesan" + (jenis ? " " + jenis : "");
}

function pesanGalat(e) {
  return e.reason || e.shortMessage || e.message || "Terjadi kesalahan";
}

// Deteksi dompet: Rabby dan MetaMask bisa terpasang bersamaan
const dompet = {};
window.addEventListener("eip6963:announceProvider", (e) => {
  if (e.detail.info.rdns === "io.rabby") dompet.rabby = e.detail.provider;
  if (e.detail.info.rdns === "io.metamask") dompet.metamask = e.detail.provider;
});
window.dispatchEvent(new Event("eip6963:requestProvider"));

async function hubungkan(jenis, nama) {
  const eth = dompet[jenis] || window.ethereum;
  if (!eth) return tampilPesan(nama + " tidak terdeteksi.", "galat");
  if (!ethers.isAddress(CONTRACT_ADDRESS)) return tampilPesan("Alamat kontrak belum diisi di app.js.", "galat");

  try {
    const provider = new ethers.BrowserProvider(eth);
    await provider.send("eth_requestAccounts", []);
    const signer = await provider.getSigner();
    akun = await signer.getAddress();
    kontrak = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

    $("btnRabby").classList.toggle("terhubung", jenis === "rabby");
    $("btnMetamask").classList.toggle("terhubung", jenis === "metamask");
    $("infoAkun").textContent = "Terhubung via " + nama + ": " + akun;
    $("btnKirim").disabled = false;

    eth.on("accountsChanged", () => location.reload());
    eth.on("chainChanged", () => location.reload());

    await muatPesan();
    tampilPesan("Silakan tulis pesan Anda di buku tamu.");
  } catch (e) {
    tampilPesan(pesanGalat(e), "galat");
  }
}

async function muatPesan() {
  try {
    const jumlah = Number(await kontrak.jumlahPesan());
    const wadah = $("daftarPesan");
    wadah.innerHTML = "";
    $("kosong").hidden = jumlah > 0;

    // Pesan terbaru di atas
    for (let i = jumlah - 1; i >= 0; i--) {
      const [pengirim, nama, isi] = await kontrak.getPesan(i);

      const item = document.createElement("div");
      item.className = "item";

      const atas = document.createElement("div");
      atas.className = "atas";
      const elNama = document.createElement("span");
      elNama.className = "nama";
      elNama.textContent = nama; // textContent mencegah XSS
      const elAlamat = document.createElement("span");
      elAlamat.className = "redup";
      elAlamat.textContent = pengirim.slice(0, 6) + "..." + pengirim.slice(-4);
      atas.append(elNama, elAlamat);

      const elIsi = document.createElement("p");
      elIsi.className = "isi";
      elIsi.textContent = isi;

      item.append(atas, elIsi);
      wadah.appendChild(item);
    }
  } catch (e) {
    tampilPesan(pesanGalat(e), "galat");
  }
}

async function kirimPesan() {
  const nama = $("inputNama").value.trim();
  const isi = $("inputIsi").value.trim();
  if (!nama || !isi) return tampilPesan("Nama dan pesan wajib diisi.", "galat");

  try {
    tampilPesan("Menunggu konfirmasi di dompet Anda...");
    const tx = await kontrak.tulisPesan(nama, isi);
    tampilPesan("Transaksi diproses, mohon tunggu...");
    await tx.wait();

    $("inputIsi").value = "";
    await muatPesan();
    tampilPesan("Pesan Anda berhasil dicatat di blockchain.", "sukses");
  } catch (e) {
    tampilPesan(pesanGalat(e), "galat");
  }
}

$("btnRabby").addEventListener("click", () => hubungkan("rabby", "Rabby Wallet"));
$("btnMetamask").addEventListener("click", () => hubungkan("metamask", "MetaMask"));
$("btnKirim").addEventListener("click", kirimPesan);
