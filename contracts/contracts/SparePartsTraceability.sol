// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Registro académico de trazabilidad de repuestos electrónicos
/// @notice Guarda identificadores y hashes de evidencia; no demuestra por sí solo la autenticidad física.
contract SparePartsTraceability {
    address public owner;

    struct Part {
        string description;
        string evidenceHash;
        uint256 registeredAt;
        bool exists;
    }

    struct TraceEvent {
        string eventType;
        string location;
        string evidenceHash;
        uint256 timestamp;
        address actor;
    }

    mapping(string => Part) private parts;
    mapping(string => TraceEvent[]) private history;

    event PartRegistered(string indexed partId, address indexed actor, uint256 timestamp);
    event TraceEventRecorded(string indexed partId, string eventType, address indexed actor, uint256 timestamp);

    modifier onlyOwner() {
        require(msg.sender == owner, "Solo el propietario");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function registerPart(
        string calldata partId,
        string calldata description,
        string calldata evidenceHash
    ) external onlyOwner {
        require(bytes(partId).length > 0, "ID requerido");
        require(!parts[partId].exists, "Repuesto ya registrado");

        parts[partId] = Part({
            description: description,
            evidenceHash: evidenceHash,
            registeredAt: block.timestamp,
            exists: true
        });

        emit PartRegistered(partId, msg.sender, block.timestamp);
    }

    function recordEvent(
        string calldata partId,
        string calldata eventType,
        string calldata location,
        string calldata evidenceHash
    ) external onlyOwner {
        require(parts[partId].exists, "Repuesto no registrado");
        history[partId].push(TraceEvent({
            eventType: eventType,
            location: location,
            evidenceHash: evidenceHash,
            timestamp: block.timestamp,
            actor: msg.sender
        }));
        emit TraceEventRecorded(partId, eventType, msg.sender, block.timestamp);
    }

    function getPart(string calldata partId) external view returns (Part memory) {
        require(parts[partId].exists, "Repuesto no registrado");
        return parts[partId];
    }

    function getHistoryCount(string calldata partId) external view returns (uint256) {
        return history[partId].length;
    }
}
