const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const OpenAI = require("openai");

const app = express();

const openai = process.env.OPENAI_API_KEY
    ? new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
    })
    : null;
app.post("/triagem", (req, res) => {
    try {
        const db = readDB();

        const pacienteId = req.body.pacienteId;

        const sintoma = String(
            req.body.sintoma || ""
        ).trim();

        const temperatura = Number(
            req.body.temperatura
        );

        const alergia = String(
            req.body.alergia || ""
        ).trim();

        const observacao = String(
            req.body.observacao || ""
        ).trim();

        if (!pacienteId) {
            return res.status(400).json({
                erro: "Selecione um paciente."
            });
        }

        if (!sintoma) {
            return res.status(400).json({
                erro: "Sintoma é obrigatório."
            });
        }

        if (
            !Number.isFinite(temperatura) ||
            temperatura < 1 ||
            temperatura > 50
        ) {
            return res.status(400).json({
                erro: "Temperatura inválida."
            });
        }

        const paciente = db.pacientes.find(
            p => String(p.id) === String(pacienteId)
        );

        if (!paciente) {
            return res.status(404).json({
                erro: "Paciente não encontrado."
            });
        }

        if (paciente.status !== "triagem") {
            return res.status(409).json({
                erro: "Este paciente não está aguardando triagem."
            });
        }

        const risco = classificarRisco(
            sintoma,
            temperatura
        );

        const triagem = {
            id: Date.now(),
            pacienteId: paciente.id,
            nome: paciente.nome,
            cpf: paciente.cpf || "",
            sintoma,
            temperatura,
            alergia,
            observacao,
            risco,
            status: "aguardando_medico",
            createdAt: new Date().toISOString()
        };

        paciente.status = "aguardando_medico";
        paciente.risco = risco;
        paciente.triagemId = triagem.id;

        db.triagens.push(triagem);

        writeDB(db);

        return res.status(201).json({
            sucesso: true,
            mensagem: "Triagem registrada.",
            triagem,
            paciente
        });

    } catch (erro) {

        console.error("Erro na triagem:", erro);

        return res.status(500).json({
            erro: "Erro ao salvar triagem."
        });

    }
});
