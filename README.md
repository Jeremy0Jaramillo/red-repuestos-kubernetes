# Red-Repuestos: orquestación blockchain con Kubernetes

Práctica con Minikube, Hyperledger Besu y una API Node.js de tres réplicas. Incluye el contrato Solidity `SparePartsTraceability`.

> **Alcance honesto del laboratorio:** el Deployment de Besu levanta un único nodo en red `dev`; las tres réplicas son instancias de la API, no tres validadores blockchain. La API consulta el nodo por JSON-RPC (`eth_chainId`, `eth_blockNumber`, `web3_clientVersion`). El contrato se compila y se puede desplegar por separado mediante Hardhat. No se afirma que el contrato esté desplegado hasta ejecutar y verificar ese paso.

## Arquitectura

```mermaid
flowchart TB
  U[Usuario / navegador] --> S[Service NodePort :30080]
  S --> A1[API Pod 1]
  S --> A2[API Pod 2]
  S --> A3[API Pod 3]
  A1 --> BS[Service Besu :8545]
  A2 --> BS
  A3 --> BS
  BS --> B[Besu nodo dev]
  B --> PVC[(PVC besu-data)]
  CM[ConfigMap] -. configuración .-> A1
  SEC[Secret demo] -. variable demo .-> A1
  C[Contrato Solidity] --> H[Hardhat: compilación / despliegue]
  H -. JSON-RPC local .-> B
```

## Requisitos

- Docker Desktop iniciado.
- Minikube.
- kubectl.
- Node.js 20 o superior y npm (para compilar el contrato).
- Git (para publicar el repositorio).

## 1. Iniciar el clúster

```powershell
minikube start --driver=docker
kubectl get nodes
```

## 2. Construir la imagen de la API dentro de Minikube

Desde la raíz del repositorio:

```powershell
minikube image build -t red-repuestos-api:1.0.0 ./api
```

## 3. Aplicar los manifiestos

```powershell
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-configmap.yaml
kubectl apply -f k8s/02-secret-demo.yaml
kubectl apply -f k8s/03-blockchain-pvc.yaml
kubectl apply -f k8s/04-blockchain-deployment.yaml
kubectl apply -f k8s/05-blockchain-service.yaml
kubectl apply -f k8s/06-api-deployment.yaml
kubectl apply -f k8s/07-api-service.yaml
```

Esperar a los despliegues:

```powershell
kubectl rollout status deployment/besu -n red-repuestos
kubectl rollout status deployment/trazabilidad-api -n red-repuestos
kubectl get all -n red-repuestos -o wide
kubectl get pvc -n red-repuestos
```

La API debe alcanzar `3/3` réplicas. El nodo Besu debe estar `1/1`. El PVC debe quedar `Bound`.

## 4. Probar la API y el nodo blockchain

En una terminal:

```powershell
kubectl port-forward service/trazabilidad-api 8080:80 -n red-repuestos
```

En otra terminal:

```powershell
Invoke-RestMethod http://localhost:8080/health
Invoke-RestMethod http://localhost:8080/config
Invoke-RestMethod http://localhost:8080/blockchain
```

`/blockchain` devuelve el chain ID, número de bloque y versión del cliente Besu si el nodo responde por JSON-RPC.

## 5. Demostrar dos cambios distintos

**Cambio 1: escalar la API a tres réplicas (y verificar el estado):**

```powershell
kubectl scale deployment/trazabilidad-api --replicas=3 -n red-repuestos
kubectl get deployment trazabilidad-api -n red-repuestos
kubectl get pods -n red-repuestos -o wide
```

**Cambio 2: cambiar un valor de configuración:**

```powershell
kubectl patch configmap trazabilidad-config -n red-repuestos --type merge -p '{"data":{"DEMO_CHANGE":"config-cambio-02"}}'
kubectl rollout restart deployment/trazabilidad-api -n red-repuestos
kubectl rollout status deployment/trazabilidad-api -n red-repuestos
```

Verificar el nuevo valor:

```powershell
Invoke-RestMethod http://localhost:8080/config
```

Si el `port-forward` se interrumpió, vuelve a ejecutarlo. La respuesta debe mostrar `config-cambio-02`. Estos son cambios de Kubernetes; no deben confundirse con transacciones del contrato.

## 6. Compilar el contrato Solidity

```powershell
cd contracts
npm install
npm run compile
```

Para desplegarlo en Besu se necesita un firmante de laboratorio con fondos en la red `dev`. No agregues una clave privada real al repositorio. Configura `BESU_RPC_URL` y `DEPLOYER_PRIVATE_KEY` solo con una clave de prueba apropiada para la configuración de génesis que uses. La red `dev` y las cuentas de prueba no son aptas para producción.

## 7. Logs y evidencias

```powershell
kubectl logs deployment/trazabilidad-api -n red-repuestos --all-pods=true
kubectl logs deployment/besu -n red-repuestos
kubectl describe deployment trazabilidad-api -n red-repuestos
kubectl get events -n red-repuestos --sort-by=.metadata.creationTimestamp
kubectl get pvc -n red-repuestos
```

## Captura evidencia real de:
### 1. `kubectl get nodes` con el nodo `Ready`.
<img width="666" height="76" alt="Screenshot 2026-12-20 173542" src="https://github.com/user-attachments/assets/721fe3ad-fc84-44d0-8375-fe4cbe79ad7c" />

### 2. `kubectl get pods` con tres Pods de API `Running` y Besu `Running`.
<img width="881" height="122" alt="image" src="https://github.com/user-attachments/assets/d1d1f6a7-f862-407e-ad85-68ad688f5a9d" />

### 3. `kubectl get pvc` con estado `Bound`.
<img width="1415" height="62" alt="image" src="https://github.com/user-attachments/assets/42512752-9bd2-4451-8d24-004428301f0b" />

### 4. Respuesta de `/blockchain` con `connected: true`.
<img width="1223" height="252" alt="Screenshot 2026-12-20 180017" src="https://github.com/user-attachments/assets/bd18b707-8651-43e2-9fb1-6e51323888da" />

### 5. Antes y después del cambio del ConfigMap.
<img width="1887" height="461" alt="Screenshot 2026-12-20 181335" src="https://github.com/user-attachments/assets/ba1bb4f3-cc14-4992-8306-e42650c115f8" />
<img width="1177" height="161" alt="Screenshot 2026-12-20 181552" src="https://github.com/user-attachments/assets/ed67ed3e-e705-487c-aec0-bd6f5430fdf4" />

### 6. Salida de `kubectl rollout status`.
<img width="1467" height="185" alt="image" src="https://github.com/user-attachments/assets/8bfc1392-6e2d-44a5-841d-cf7eebe7cf98" />

### 7. Logs de API y Besu.
<img width="1258" height="367" alt="image" src="https://github.com/user-attachments/assets/4c5823a1-19af-4469-965d-5bb4ec2724a6" />

## Persistencia, escalabilidad y seguridad

- **Escalabilidad:** la API es stateless y puede escalar horizontalmente con `kubectl scale` o HPA. Un nodo blockchain no se escala clonando Pods sin configurar consenso, identidad, claves y almacenamiento propios.
- **Persistencia:** Besu usa un PVC `ReadWriteOnce`. Para producción se requiere StorageClass durable, backups consistentes, pruebas de restauración y monitorización.
- **Configuración:** ConfigMap contiene URL RPC y variables no sensibles.
- **Secretos:** Secret contiene un token ficticio únicamente para demostrar la inyección de variables. En Kubernetes, base64 no es cifrado. En producción habilitar cifrado en reposo, RBAC estricto, rotación y un gestor externo de secretos.
- **Blockchain:** el nodo `dev` es de demostración, no una red de consorcio. Producción requeriría una red permissioned con validadores separados por organizaciones y consenso configurado (por ejemplo QBFT).

## Limpieza del laboratorio

```powershell
kubectl delete namespace red-repuestos
minikube stop
```
