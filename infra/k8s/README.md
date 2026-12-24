# Kubernetes manifests

`api` (horizontally autoscaled for 500k concurrent booking requests) and `worker` deployments,
HPA, PodDisruptionBudgets and config. Applied per environment with Kustomize overlays:

```bash
kubectl apply -k infra/k8s/base
```
