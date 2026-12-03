---
id: openshift-observability
---

# Lab — OpenShift Virtualization Observability with IBM Cloud Monitoring

**Duration:** 45–60 minutes  | **Environment:** Red Hat OpenShift Virtualization / IBM Cloud Monitoring

## 1. Learning objectives

- Compare monitoring visibility from different data sources within an existing IBM Cloud Monitoring instance.
- Distinguish metrics collected by the IBM Cloud Monitoring (Sysdig) agent deployed in the OpenShift cluster from metrics collected by the Sysdig agent installed directly inside a VM.
- Observe and compare CPU, memory, network traffic, filesystem, process-level and application-level metrics.
- Understand the additional visibility provided by guest-level monitoring.

## 2. Architecture and prerequisites

```mermaid
flowchart TD
    subgraph O[OpenShift cluster]
        direction TB

        subgraph ROW[" "]
            direction LR

            subgraph CL[" "]
                direction TB
                K[KubeVirt virtualization metrics]
                C[Existing cluster Sysdig agent]
                K --> C
            end

            subgraph V[Linux virtual machine]
                direction TB
                W[Guest OS and application]
                G[Sysdig Linux agent - installed during lab]
                W --> G
            end
        end
    end

    C --> M[Existing IBM Cloud Monitoring instance]
    G --> M

    style ROW fill:none,stroke:none
    style CL fill:none,stroke:none
```

The cluster agent remains active throughout the lab. Only the guest agent is installed during the exercise. Cluster-level monitoring can expose VM CPU, memory, virtual network and storage statistics, and some guest filesystem data through QEMU Guest Agent. It does not automatically expose arbitrary guest Linux processes or application business metrics.

### Prerequisites

- Existing IBM Cloud Monitoring instance and add-on installed on the OpenShift cluster. For this tutorial this is done by the IBM administrator already.
- OpenShift Virtualization enabled; an existing disposable Linux VM (RHEL-compatible or Ubuntu).
- `oc` access and SSH or console access to the VM with sudo privileges.
- Permission to view both Kubernetes and host metrics in the same Monitoring instance and obtain its ingestion access key.
- An Virtual Machine in your namespace VM-"your-name"-1. This can be a previously provisioned VM or you can create a VM **observability-vm-"your-name"** using the [tutorial](https://ibm-cloud-assets.github.io/rovs-tutorial/docs/vm-management)

The examples assume a VM named `observability-vm-"your-name"` in the `observability-lab` namespace. Substitute your actual values. Use a disposable VM, not production. The commands are examples and have not been executed in your environment.

## 3. Establish the baseline — without a guest Sysdig agent

Open your IBM Cloud Monitoring instance.
1. Click the ☰ menu in the upper-left corner.

![Monitoring instance](images/image-42.png)

2. Click **Monitoring**

![instance](images/image-43.png)

3. Click the **shared-monitoring-eu-de** instance

![Dashboard](images/image-44.png)

4. Click **dashboard** at the upper-right corner

![Dashboard](images/open-dashboard.png)

5. From the left-hand menu, select **Dashboards > Applications > OpenShift Virtualization VM Details**.

![Explore details](images/image-46.png)

6. Explore the available VM metrics. Find the **Copy to My Dashboards** at the upper-right corner if you plan to use this dashboard more often.


### PromQL
Prometheus is an open-source monitoring and metrics system. OpenShift Virtualization / KubeVirt exposes metrics in Prometheus format. Those metrics are collected and sent to IBM Cloud Monitoring.
IBM Cloud Monitoring lets you use the Prometheus Query Language (PromQL) to select and aggregate time-series metric data. [Read more about PromQL](https://cloud.ibm.com/docs/monitoring?topic=monitoring-promql&locale=en)

1. From the left-hand menu, select **Explore > PromQL Query** and run the following queries.

![PromQL Query explorer](./images/open-promQL.png)

In Monitoring, select a recent time range (e.g. 5 minutes). Use the VM details dashboard or these PromQL queries, replacing namespace/name and VM name as necessary:

| Signal | Cluster-level PromQL |
|---|---|
| CPU (cores consumed) | `sum(rate(kubevirt_vmi_cpu_usage_seconds_total{namespace="observability-lab",name=observability-"vm-your-name"}[5m]))` |
| Resident memory (bytes) | `kubevirt_vmi_memory_resident_bytes{namespace="observability-lab",name=observability-"vm-your-name"}` |
| Available memory (bytes, if exposed) | `kubevirt_vmi_memory_available_bytes{namespace="observability-lab",name=observability-"vm-your-name"}` |
| Network receive (bytes/s) | `sum by (interface)(rate(kubevirt_vmi_network_receive_bytes_total{namespace="observability-lab",name=observability-"vm-your-name"}[5m]))` |
| Network transmit (bytes/s) | `sum by (interface)(rate(kubevirt_vmi_network_transmit_bytes_total{namespace="observability-lab",name=observability-"vm-your-name"}[5m]))` |
| Disk write throughput (bytes/s) | `sum by (drive)(rate(kubevirt_vmi_storage_write_traffic_bytes_total{namespace="observability-lab",name=observability-"vm-your-name"}[5m]))` |
| Guest filesystem used (bytes, if exposed) | `kubevirt_vmi_filesystem_used_bytes{namespace="observability-lab",name=observability-"vm-your-name"}` |

Example output ![promQL](images/image-48.png)

2. Check guest filesystem capacity with kubevirt_vmi_filesystem_capacity_bytes. The metric reports filesystem capacity inside the guest VM, rather than PVC capacity or disk I/O. Check the returned labels, such as disk_name and file_system_type, to identify each filesystem before creating aggregated queries.

![filesystem](images/image-49.png)

### Linux host view

Try to locate the VM's Linux processes in the host/program views. The worker's QEMU process is not the guest application. Record what you can and cannot see, distinguishing missing data from a measured zero.

1. From the left-hand menu, select **Dashboards > Host Infrastructure > Linux Host View**.

![Linux Host View before guest agent installation](./images/open-linux-host-view.png)

2. Explore the Overview. Find (only) the three Linux hosts (bare metal nodes) part of the ROVS cluster

![linux host overview](images/image-51.png)

In this lab environment, only three hosts are visible at this stage, corresponding to the three bare metal nodes.

## 4. Generate a repeatable workload inside the VM

Run the following workload commands directly in the VM terminal. No scripts or additional files need to be created. Each command or command block generates a temporary workload so that its effect can be observed in the monitoring metrics. Use the same workloads during both the before and after tests so that the results can be compared consistently. Keep the test duration, VM size, and target VM unchanged. Run only one workload at a time and allow the metrics to return to their normal levels before starting the next test. Record the UTC start and end time of each test.

Run each sustained workload for approximately 3 minutes. For the disk allocation test, create the allocation and retain it for approximately 3 minutes before removing it.

Use a 30-minute dashboard time range to compare the results. For rate-based metrics, use a 1–2 minute rate window where the metric sampling interval supports it. Alternatively, retain the 5-minute rate window for smoother, less responsive trends.

Run at least one of the below workloads. e.g. CPU. If you have time optionally run the memory and file system workloads.

### 4.1 CPU

Run the following command directly in the VM terminal. It starts a CPU-intensive Python process and automatically stops it after 3 minutes.

```bash
timeout 180s python3 -c 'while True: pass' || test "$?" -eq 124
```

Expected: roughly one busy vCPU, visible at the virtualization layer. Guest monitoring will additionally identify the busy Python program.

### 4.2 Memory **(Optional)**

This test Allocates 256 MiB of memory. It will touch the allocated memory so the guest OS actually backs the pages and it will hold the memory for 180 seconds.
It will exit after 180 seconds, after which the memory can be released.

```bash
python3 - <<'PY'
import time
x = bytearray(256 * 1024 * 1024)
for i in range(0, len(x), 4096):
    x[i] = 1
print('Holding 256 MiB for 180 seconds', flush=True)
time.sleep(180)
PY
```

Expected: increased guest memory use. Hypervisor resident memory may not fall immediately after the allocation is freed.

### 4.3 Filesystem and storage **(Optional)**

This test creates a temporary directory and a 256 MiB test file, keeps the file for 3 minutes, and then deletes both.

```bash
LABDIR=$(mktemp -d /var/tmp/obs-lab.XXXXXX)
printf '%s\n' "$LABDIR"
df -h "$LABDIR"
# Proceed only if there is at least 1 GiB available.
dd if=/dev/zero of="$LABDIR/test.bin" bs=1M count=256 conv=fsync status=progress
df -h "$LABDIR"
sleep 180
rm -f "$LABDIR/test.bin"
rmdir "$LABDIR"
```

**Expected:** You should see disk write activity and filesystem usage increase by approximately 256 MiB. The test keeps the file for 3 minutes before deleting it, giving you time to observe the change in the monitoring metrics.

## 5. Install the Sysdig agent inside the VM

In the existing IBM Cloud Monitoring instance, obtain the ingestion access key and the regional collector hostname from the agent deployment instructions. Use the same instance as the cluster, not a new instance. Choose public/private endpoint based on guest network reachability. Verify DNS and TCP access; private endpoints require appropriate network routing.

1. On the VM, install matching kernel headers if required by the supported agent driver:

```bash
# RHEL-compatible distributions (E.g. Fedora)
sudo dnf install -y curl "kernel-devel-$(uname -r)"
# OR Ubuntu/Debian
# sudo apt-get update && sudo apt-get install -y curl "linux-headers-$(uname -r)"
```

2. In your IBM Cloud Monitoring instance, retrieve the agent installation command for the public endpoint.

![Linux agent installation instructions](./images/monitoring-sysdig-agent.png)

```bash
curl -sL https://ibm.biz/install-sysdig-agent | sudo bash -s -- -a yourkey -c ingest.eu-de.monitoring.cloud.ibm.com --collector_port 6443 --secure true --additional_conf 'sysdig_api_endpoint: eu-de.monitoring.cloud.ibm.com\nhost_scanner:\n  enabled: true\n  scan_on_start: true\nkspm_analyzer:\n  enabled: true'
```

The Sysdig agent is installed with the default Kmod driver. 

3. Switch to the Universal eBPF driver and restart the agent.

```bash
sudo sed -i 's/^#* *SYSDIG_AGENT_DRIVER=.*/SYSDIG_AGENT_DRIVER=universal_ebpf/' /etc/sysconfig/dragent  
  
sudo systemctl enable dragent
sudo systemctl restart dragent  
sudo systemctl status dragent
```

4. Verify that the agent is running and active.

![Sysdig agent service status](./images/agent-status.png)

5. In the IBM Cloud monitoring Dashboard view open the **Linux Host View**

The information provided by the sysdig agent is not merged inside the OpenShift Virtualization VM Details dashboard. The guest however now appears as a separate monitored Linux host. When you open the Linux Host Overview. in the dashboard you will see that it has additional metrics provided by the sysdig agents.

![VM in linux host view](images/image-52.png)

In the dashboard find additional metrics provided by the sysdig agents.

![Linux host visibility after guest agent installation](images/image-53.png)

## 6. Explore guest-level metrics and repeat the workload **(Optional)**

In PromQL Explorer, start with `sysdig_host_cpu_used_percent` and inspect the hostname and tag labels. The examples below use `host_hostname` as an example selector; use the actual label and hostname returned by your instance. If the label differs, replace it in every query. Never interpret a cluster worker's series as the guest's.

| Signal | Guest-level PromQL examples |
|---|---|
| CPU utilization (%) | `sysdig_host_cpu_used_percent{host_hostname=observability-"vm-your-name"}` |
| CPU cores used | `sysdig_host_cpu_cores_used{host_hostname=observability-"vm-your-name"}` |
| Memory utilization (%) | `sysdig_host_memory_used_percent{host_hostname=observability-"vm-your-name"}` |
| Memory used (bytes) | `sysdig_host_memory_used_bytes{host_hostname=observability-"vm-your-name"}` |
| Program CPU | `sysdig_program_cpu_cores_used{host_hostname=observability-"vm-your-name"}` |
| Program memory (bytes) | `sysdig_program_memory_used_bytes{host_hostname=observability-"vm-your-name"}` |

For filesystem and network metrics, discover the available metric names in your instance using the metric picker or:

```promql
{__name__=~"sysdig_host_(fs|net)_.*",host_hostname=observability-"vm-your-name"}
```

Select root filesystem utilization, filesystem usage/capacity, network received/transmitted bytes or bytes/s. Use the metric definition to distinguish counters from already-calculated rates; apply `rate()` only to counters. Inspect mount/device/interface labels when available, and use matching scopes. Use the Linux integration dashboards for host overview, filesystem and top programs if available.

Repeat Section 4 with the guest agent active. For program CPU/memory, segment by the available program label (often a program name rather than PID). Identify Python. Monitor Light does not guarantee per-PID visibility or deep protocol inspection. Use local `ps` as ground truth.

## 7. Compare the results in a single dashboard 

Create one dashboard in IBM Cloud Monitoring that shows what you can observe from outside the VM versus what becomes visible after installing the Sysdig agent inside the Linux VM.
We will create a dashboard and add panels for:

- VM CPU cores vs guest CPU cores (same units; separate series).
- VM resident memory vs guest used memory (GiB; distinct semantics).
- VM virtual NIC RX/TX vs guest NIC RX/TX (bytes/s; match interfaces).
- VM disk write throughput (bytes/s).
- Guest filesystem utilization (%) and KubeVirt filesystem utilization if available (same mount; used/capacity × 100).
- Top guest programs by CPU and memory.
- Application HTTP requests/s, if explicitly ingested.

1. Open your existing IBM Cloud Monitoring instance and navigate to Dashboards. Create a new dashboard, using the dashboard creation option available in your Monitoring UI.

![new dashboard](images/image-54.png)

2. Name it `OpenShift VM — cluster vs guest observability` and click **Save**

![new dashboard](images/image-56.png)

### 7.1 Add a panel with CPU metrics

1. Set two CPU metrics:

- KubeVirt CPU: CPU consumption measured by the virtualization layer.
- Guest CPU: CPU consumption measured by the Sysdig agent inside Fedora.

2. Create a new time-series panel and select PromQL as the query type.

3. Add the Kubevirt query to the panel:
Enter:

```promql
sum(
rate(
kubevirt_vmi_cpu_usage_seconds_total{
namespace="vm-bert-1",
name="fedora01"
}[5m]
)
)
```

This measures the CPU cores consumed by your VM from the hypervisor level.

4. Add the below Sysdig query to the same panel:
Enter

```promql
sysdig_host_cpu_cores_used{
host_hostname="fedora01"
}
```

This measures the CPU cores consumed by your VM from the VM agent.

![set promql](images/image-59.png)

Click **Save**

Observe the panel with your own configured metrics
These two metrics show CPU consumption from different monitoring layers. KubeVirt measures CPU usage at the virtualization layer, while the Sysdig agent measures CPU usage from inside the Linux guest. Displaying both makes it possible to compare how the same workload is observed at each layer.

The values may not be exactly the same. The metrics are collected at different points and may use different sampling intervals and calculations. For example, a KubeVirt PromQL query using rate(...[5m]) averages CPU activity over a five-minute window, while the guest metric may respond more quickly to changes. Focus primarily on whether both metrics show the same overall CPU activity and trend rather than expecting identical values.

![CPU](images/image-57.png)

### 7.2 Add a memory panel **(Optional)**

1. Create a new Time Series panel named:

![memory panel](images/image-60.png)

Memory - VM vs Guest

2. Query A: KubeVirt VM memory

Add:

```promql
kubevirt_vmi_memory_resident_bytes{
namespace="vm-your name-1",
name="vm-to-observe"
}
```

Query Display Name: KubeVirt - Resident memory

3. Query B: Linux guest memory

Add:

```promQL
sysdig_host_memory_used_bytes{
  host_hostname="m-to-observe"
}
```

Query Display Name: Guest - Used memory

Run the memory workload in the VM:

```bash
python3 - <<'PY'
import time
x = bytearray(256 * 1024 * 1024)
for i in range(0, len(x), 4096):
    x[i] = 1
print('Holding 256 MiB for 180 seconds', flush=True)
time.sleep(180)
PY
```

![Memory panel added](images/image-62.png)

The two series provide different perspectives on VM memory.
The KubeVirt metric shows memory from the virtualization layer. The guest metric shows how the Linux VM accounts for memory inside the operating system.
Do not expect the values to be identical. Guest memory accounting includes concepts such as used, available and cached memory, while the virtualization layer is observing the VM externally.
The important result is that the 256 MiB workload should produce an observable change in the guest metrics and potentially related changes in the VM-level metrics.

### 7.3 Panels you can add in your own time

| Signal | Cluster agent only | Cluster + guest agent |
|---|---|---|
| Network | Virtual NIC traffic/errors | Plus guest network metrics, depending on collection |
| Storage | Virtual disk I/O | Plus guest filesystem context |
| Filesystem | May be available via QEMU Guest Agent | Guest filesystem metrics and mount context where supported |
| Guest programs | Not directly exposed by virtualization metrics | Program-level resource consumption |

## 8. Automation

The installation of the Sysdig agent we have just performed was done manually. Obviously, this approach is not ideal when dealing with a large number of VMs.

Fortunately, there are simple ways to automate the installation process. One option is to include the Sysdig agent installation steps in the VM's YAML configuration file, specifically in the cloud-init section, so that the agent is automatically installed when the VM is created.

Another option is to create golden images with the Sysdig agent already installed and configured. This allows you to deploy new VMs with the agent pre-installed, saving time and ensuring consistency across your infrastructure.  
  
Extract from a yaml file with the cloud init section :  

```yaml
  - name: cloudinitdisk
          cloudInitNoCloud:
            userData: |
              #cloud-config

              runcmd:
                # Install prerequisites
                - dnf install -y curl "kernel-devel-$(uname -r)"

                # Install Sysdig Agent
                - |
                  curl -sL https://ibm.biz/install-sysdig-agent | bash -s -- \
                    -a YOUR_SYSDIG_ACCESS_KEY \
                    -c ingest.eu-de.monitoring.cloud.ibm.com \
                    --collector_port 6443 \
                    --secure true \
                    --additional_conf 'sysdig_api_endpoint: eu-de.monitoring.cloud.ibm.com
                  host_scanner:
                    enabled: true
                    scan_on_start: true
                  kspm_analyzer:
                    enabled: true'

                # Configure Universal eBPF driver
                - sed -i 's/^#* *SYSDIG_AGENT_DRIVER=.*/SYSDIG_AGENT_DRIVER=universal_ebpf/' /etc/sysconfig/dragent

                # Enable and restart Sysdig Agent
                - systemctl enable dragent
                - systemctl restart dragent
```

Note: The YAML configuration is provided as an example to illustrate how the Sysdig Agent installation can be automated using cloud-init. It is intended as a starting point and should be adapted to your environment.

For demonstration purposes, the Sysdig Access Key is shown directly in the configuration. This is not recommended for production environments. Hardcoding credentials in YAML files can expose sensitive information, especially if these files are stored in version control systems or shared.

In production, use a secure secrets management solution to retrieve and inject the Sysdig Access Key at runtime.


## 9. Key takeaways

Cluster monitoring provides the virtualization and Kubernetes context. Guest monitoring complements it with operating system and program-level detail. Application-specific metrics require instrumentation and ingestion. Both layers can be analyzed centrally using the existing IBM Cloud Monitoring instance.

## References

- [IBM Cloud — Working with the Linux agent](https://cloud.ibm.com/docs/monitoring?topic=monitoring-agent_linux)
- [IBM Cloud — OpenShift Virtualization observability](https://cloud.ibm.com/docs/virtualization-solutions?topic=virtualization-solutions-observability-design)
- [Sysdig — KubeVirt integration](https://docs.sysdig.com/en/docs/sysdig-monitor/integrations/integration-library/kubevirt/)
- [Sysdig — Linux integration](https://docs.sysdig.com/en/docs/sysdig-monitor/integrations/integration-library/linux/)
- [Sysdig — Monitor Light metrics](https://docs.sysdig.com/en/administration/metrics-available-in-monitor-light/)
- [Sysdig — Host metrics](https://docs.sysdig.com/en/docs/sysdig-monitor/metrics/metricslibrary/host/)
- [Sysdig — Program metrics](https://docs.sysdig.com/en/docs/sysdig-monitor/metrics/metricslibrary/program/)
- [IBM Cloud — Viewing metrics](https://cloud.ibm.com/docs/monitoring?topic=monitoring-monitoring)
- [Sysdig documentation — Prometheus collection (see agent configuration for your version)](https://docs.sysdig.com/)
