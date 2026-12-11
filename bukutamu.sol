// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title BukuTamu - Buku tamu digital di blockchain
/// @notice Siapa pun bisa menulis pesan. Pesan tersimpan permanen dan tidak bisa diubah.
contract BukuTamu {
    struct Pesan {
        address pengirim;
        string nama;
        string isi;
    }

    Pesan[] private daftarPesan;

    event PesanDitulis(uint256 indexed id, address indexed pengirim, string nama);

    function tulisPesan(string calldata _nama, string calldata _isi) external {
        require(bytes(_nama).length > 0 && bytes(_nama).length <= 30, "Nama harus 1-30 karakter");
        require(bytes(_isi).length > 0 && bytes(_isi).length <= 200, "Pesan harus 1-200 karakter");

        daftarPesan.push(Pesan(msg.sender, _nama, _isi));
        emit PesanDitulis(daftarPesan.length - 1, msg.sender, _nama);
    }

    function jumlahPesan() external view returns (uint256) {
        return daftarPesan.length;
    }

    function getPesan(uint256 _id)
        external
        view
        returns (address pengirim, string memory nama, string memory isi)
    {
        require(_id < daftarPesan.length, "Pesan tidak ada");
        Pesan storage p = daftarPesan[_id];
        return (p.pengirim, p.nama, p.isi);
    }
}
