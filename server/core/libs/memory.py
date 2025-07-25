import psutil
import os
import time
import tracemalloc
from functools import wraps
from flask import Blueprint, request, g

sku_bifurcation_resources = Blueprint("sku_bifurcation_resources", __name__)

def memory_monitor(f):
    """Decorator to monitor memory usage for each request"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # Start tracing memory allocations
        tracemalloc.start()
        
        # Get initial memory usage
        process = psutil.Process(os.getpid())
        initial_memory = process.memory_info().rss / 1024 / 1024  # MB
        initial_time = time.time()
        
        print(f"\n=== MEMORY MONITOR START: {f.__name__} ===")
        print(f"Initial Memory: {initial_memory:.2f} MB")
        print(f"Request: {request.method} {request.url}")
        
        try:
            # Execute the original function
            result = f(*args, **kwargs)
            
            # Get final memory usage
            final_memory = process.memory_info().rss / 1024 / 1024  # MB
            execution_time = time.time() - initial_time
            
            # Get current memory snapshot
            current, peak = tracemalloc.get_traced_memory()
            tracemalloc.stop()
            
            # Calculate memory difference
            memory_diff = final_memory - initial_memory
            
            print(f"Final Memory: {final_memory:.2f} MB")
            print(f"Memory Difference: {memory_diff:+.2f} MB")
            print(f"Peak Memory (during request): {peak / 1024 / 1024:.2f} MB")
            print(f"Current Allocated: {current / 1024 / 1024:.2f} MB")
            print(f"Execution Time: {execution_time:.3f} seconds")
            
            # Warning if memory usage is high
            if final_memory > 400:  # 400MB threshold (close to 512MB limit)
                print(f"⚠️  WARNING: High memory usage detected!")
            
            if memory_diff > 50:  # 50MB increase threshold
                print(f"⚠️  WARNING: Large memory increase detected!")
                
            print(f"=== MEMORY MONITOR END: {f.__name__} ===\n")
            
            return result
            
        except Exception as e:
            # Still log memory even if there's an error
            final_memory = process.memory_info().rss / 1024 / 1024
            memory_diff = final_memory - initial_memory
            execution_time = time.time() - initial_time
            
            tracemalloc.stop()
            
            print(f"ERROR - Final Memory: {final_memory:.2f} MB")
            print(f"ERROR - Memory Difference: {memory_diff:+.2f} MB")
            print(f"ERROR - Execution Time: {execution_time:.3f} seconds")
            print(f"=== MEMORY MONITOR END (ERROR): {f.__name__} ===\n")
            
            raise e
    
    return decorated_function

def detailed_memory_monitor(f):
    """More detailed memory monitoring with breakpoints"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        process = psutil.Process(os.getpid())
        
        def log_memory(checkpoint_name):
            memory = process.memory_info().rss / 1024 / 1024
            print(f"  📊 {checkpoint_name}: {memory:.2f} MB")
            return memory
        
        print(f"\n=== DETAILED MEMORY MONITOR: {f.__name__} ===")
        initial_memory = log_memory("Start")
        
        try:
            # You can add custom checkpoints in your function
            g.log_memory = log_memory
            result = f(*args, **kwargs)
            
            final_memory = log_memory("End")
            print(f"  💾 Total Change: {final_memory - initial_memory:+.2f} MB")
            print(f"=== DETAILED MEMORY MONITOR END ===\n")
            
            return result
            
        except Exception as e:
            log_memory("Error")
            print(f"=== DETAILED MEMORY MONITOR END (ERROR) ===\n")
            raise e
    
    return decorated_function